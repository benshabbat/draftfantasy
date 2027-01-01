import "server-only";
import { DEMO, ENTRY_ID, FPL_CLASSIC, LEAGUE_ID } from "@/lib/config";
import { demoBundle, demoHistory, demoLineups, demoStats, demoTimelines } from "@/lib/demo/demo";
import { compose } from "@/lib/league/compose";
import { hasLeft, isOver, shownGw } from "@/lib/league/raw";
import { buildRound } from "@/lib/league/round";
import { buildSeasonStats } from "@/lib/league/season-stats";
import { readHistory, readSchedule } from "@/lib/league/season";
import { buildMarket } from "@/lib/market/market";
import { recapRows, type Recap } from "@/lib/match/recap";
import { RECENT_ROUNDS, roundOf } from "@/lib/player/role";
import { summarizeSpots, type Spots, type Start } from "@/lib/player/spots";
import { PAST_STARTS, SPOTS_UNTIL } from "@/lib/player/spots-data";
import { HOUR, MINUTE, SEC } from "@/lib/time";
import type { Lineups, LiveState, LiveTransfer, Market, PlayerDetails, PlayerLive, RawBootstrap, RawBundle, RawClassicElement, RawGame, RawHistory, RawLeague, RawLive, RawNextFixture, RawOwnership, RawPicks, RawTransaction, RecentRound, Round, RoundPicks, Stats, Timelines } from "@/lib/types";
import { loadMatches, loadShots, loadSpots } from "./espn";
import { cached, fetchJson } from "./http";
import { getTeamNews } from "./team-news";

export const getBootstrap = () => cached<RawBootstrap>("/bootstrap-static", 5 * MINUTE);
export const getOwnership = () => cached<RawOwnership>(`/league/${LEAGUE_ID}/element-status`, MINUTE);
const getLeague = () => cached<RawLeague>(`/league/${LEAGUE_ID}/details`, MINUTE);
const getGame = () => cached<RawGame>("/game", 30 * SEC);
const getFixtures = (gw: number) => cached<RawNextFixture[]>(`/event/${gw}/fixtures`, 10 * MINUTE);
/** הניקוד של מחזור. now: המחזור שעכשיו משחקים בו, ולכן הוא משתנה כל הזמן. */
const getLive = (gw: number, now: boolean) => cached<RawLive>(`/event/${gw}/live`, now ? 15 * SEC : HOUR);

/** רשימת הבועטים. תוספת בלבד: אם FPL הרגיל לא עונה, האתר ממשיך בלעדיה ומנסים שוב אחרי חמש דקות. */
let takers: { until: number; value: Promise<RawClassicElement[]> } | null = null;
function getTakers(): Promise<RawClassicElement[]> {
  if (takers && Date.now() < takers.until) return takers.value;
  const mine = {
    until: Date.now() + 30 * MINUTE,
    value: fetchJson<{ elements: RawClassicElement[] }>(FPL_CLASSIC, 5 * SEC)
      .then((b) => b.elements.filter((e) => e.penalties_order || e.corners_and_indirect_freekicks_order || e.direct_freekicks_order))
      .catch((err: unknown) => {
        console.error("[set-pieces]", err);
        mine.until = Date.now() + 5 * MINUTE;
        return [];
      }),
  };
  takers = mine;
  return mine.value;
}

/** מי פתח וכמה שיחק במחזורים הקודמים. תוספת בלבד: מחזור שלא נטען פשוט חסר. */
async function getRecent(gw: number): Promise<RecentRound[]> {
  const past = Array.from({ length: RECENT_ROUNDS }, (_, i) => gw - RECENT_ROUNDS + i).filter((n) => n >= 1);
  const rounds = await Promise.all(past.map((n) =>
    cached<RecentRound>(`recent:${n}`, HOUR, async () => roundOf(n, await fetchJson<RawLive>(`/event/${n}/live`)))
      .catch((err: unknown) => { console.error("[recent]", err); return null; })));
  return rounds.filter((r) => r !== null);
}

async function loadBundle(): Promise<RawBundle> {
  const [game, bootstrap, league, ownership, tx, setPieces] = await Promise.all([
    getGame(),
    getBootstrap(),
    getLeague(),
    getOwnership(),
    cached<{ transactions: RawTransaction[] }>(`/draft/league/${LEAGUE_ID}/transactions`, MINUTE),
    getTakers(),
  ]);
  const gw = shownGw(game);
  const entryIds = league.league_entries.flatMap((e) => (e.entry_id === null ? [] : [e.entry_id]));
  const [live, recent, picks] = await Promise.all([
    getLive(gw, true),
    getRecent(gw),
    Promise.all(
      entryIds.map(async (id) => {
        // לפני הנעילה ההרכבים עוד לא ציבוריים, ואז פשוט אין סגל להציג.
        const p = await cached<RawPicks>(`/entry/${id}/event/${gw}`, 5 * MINUTE).catch(() => ({ picks: [] }));
        return [id, p] as const;
      }),
    ),
  ]);
  const byCode = new Map(bootstrap.elements.map((e) => [e.code, e.id]));
  return {
    game, bootstrap, league, live, recent, ownership, transactions: tx.transactions, picks: Object.fromEntries(picks),
    setPieces: Object.fromEntries(
      setPieces.flatMap((e) => {
        const id = byCode.get(e.code);
        return id === undefined ? [] : [[id, {
          penalties: e.penalties_order ?? undefined,
          corners: e.corners_and_indirect_freekicks_order ?? undefined,
          freeKicks: e.direct_freekicks_order ?? undefined,
        }] as const];
      }),
    ),
  };
}

const bundle = async () => (DEMO ? demoBundle() : loadBundle());
const stateOf = (raw: RawBundle, extra: number[]) => compose(raw, { entryId: ENTRY_ID, now: new Date().toISOString(), demo: DEMO, extra });
/** פרטי השחקנים שמופיעים בתשובה, לפי הסדר */
function playersOf(raw: RawBundle, ids: number[]): PlayerLive[] {
  const { players } = stateOf(raw, ids);
  return ids.flatMap((id) => players[id] ?? []);
}

/** extra: שחקנים שצריך להוסיף גם אם הם לא בליגה, למשל כאלה שבמעקב */
export const getLiveState = async (extra: number[] = []): Promise<LiveState> => stateOf(await bundle(), extra);

/** כל שחקני הליגה האנגלית, לחיפוש. בלי מי שעזב. */
export async function getAllPlayers(): Promise<PlayerLive[]> {
  const raw = await bundle();
  return Object.values(stateOf(raw, raw.bootstrap.elements.filter((e) => !hasLeft(e)).map((e) => e.id)).players);
}

/** המלצות ועדכונים, יחד עם פרטי השחקנים שמופיעים בהם. transfers: נטענים במקביל, כדי לא לחכות פעמיים. */
export async function getMarket(transfers?: Promise<LiveTransfer[] | undefined>): Promise<{ market: Market; players: PlayerLive[] }> {
  const [raw, known, lineups] = await Promise.all([bundle(), transfers, getTeamNews()]);
  const market = buildMarket(raw, ENTRY_ID, { known, lineups });
  const ids = [...new Set([
    ...[...market.recommended, ...market.mine].map((r) => r.id),
    ...market.updates.map((u) => u.playerId),
    ...market.rounds.flatMap((r) => r.claims.flatMap((c) => [c.inId, c.outId])),
    ...market.byRound.flatMap((r) => r.free.map((x) => x.id)),
    ...market.freeTakers,
    ...Object.values(market.transferIds),
    ...market.setPieces.flatMap((t) => [...t.penalties, ...t.corners, ...t.freeKicks]),
  ])];
  return { market, players: playersOf(raw, ids) };
}

/** ההכנה למחזור אחד. שלושת הקרובים כבר בשוק, ולרחוקים יותר מביאים את המשחקים. */
export async function getPlan(gw: number, transfers?: Promise<LiveTransfer[] | undefined>): Promise<{ plan: RoundPicks; players: PlayerLive[] }> {
  const [raw, known, lineups] = await Promise.all([bundle(), transfers, getTeamNews()]);
  const games = raw.bootstrap.fixtures ?? {};
  const list = games[gw] ?? (DEMO ? [] : await getFixtures(gw));
  const plan = buildMarket({ ...raw, bootstrap: { ...raw.bootstrap, fixtures: { ...games, [gw]: list } } }, ENTRY_ID, { known, lineups, only: gw }).byRound[0]!;
  return { plan, players: playersOf(raw, plan.free.map((r) => r.id)) };
}

/** מה קרה בכל משחק במחזור: שערים, בישולים, כרטיסים וחילופים, עם פרטי השחקנים. וההרכבים, בלי פרטים, כי הם נטענים רק כשפותחים הרכב. */
export async function getTimelines(): Promise<{ timelines: Timelines; lineups: Lineups; stats: Stats; players: PlayerLive[] }> {
  const raw = await bundle();
  const { timelines, lineups, stats } = DEMO ? { timelines: demoTimelines(raw), lineups: demoLineups(raw), stats: demoStats(raw) } : await loadMatches(raw);
  const ids = [...new Set(Object.values(timelines).flat().flatMap((e) => [e.who.id, e.other?.id ?? null]))].filter((id) => id !== null);
  return { timelines, lineups, stats, players: playersOf(raw, ids) };
}

/** המשחקים של מחזור עתידי. בהדגמה יש רק את שלושת המחזורים הקרובים. */
export async function getRound(gw: number): Promise<Round> {
  if (DEMO) {
    const { bootstrap, league } = demoBundle();
    return buildRound(gw, bootstrap.fixtures?.[gw] ?? [], bootstrap, league, ENTRY_ID);
  }
  const [list, bootstrap, league] = await Promise.all([getFixtures(gw), getBootstrap(), getLeague()]);
  return buildRound(gw, list, bootstrap, league, ENTRY_ID);
}

/** מי הרשים במחזור שהתחיל. players: מי שכבר עזב את הליגה, ולכן לא נמצא במאגר החיפוש. */
export async function getRecap(gw: number): Promise<{ recap: Recap; players: PlayerLive[] }> {
  const raw = await bundle();
  const past = gw !== raw.game.current_event;
  const live = !past ? raw.live : DEMO ? { elements: {}, fixtures: [] } : await getLive(gw, false);
  const { shots, missing } = DEMO
    ? { shots: Object.fromEntries(Object.values(demoStats(raw)).flatMap((m) => m.shooters.flatMap((s) => (s.who.id === null ? [] : [[s.who.id, { shots: s.shots, onTarget: s.onTarget, created: 0 }]])))), missing: 0 }
    : await loadShots(live, raw.bootstrap);
  const rows = recapRows(live, shots);
  const gone = new Set(raw.bootstrap.elements.filter(hasLeft).map((e) => e.id));
  return {
    recap: { gw, over: live.fixtures.length > 0 && live.fixtures.every(isOver), missing, rows },
    players: playersOf(raw, rows.map((r) => r.id).filter((id) => gone.has(id))),
  };
}

/** המספרים של כל השחקנים והסגלים מתחילת העונה */
export const getSeasonStats = async () => buildSeasonStats(await bundle());

const SPOT_ROUNDS = 6;
/** התפקיד המדויק של כל שחקן. המחזורים הישנים שמורים בקובץ, והאחרונים נטענים. */
export async function getSpots(): Promise<Spots> {
  const starts = new Map<number, Start[]>(Object.entries(PAST_STARTS).map(([id, list]) => [Number(id), [...list]]));
  if (!DEMO) {
    const [game, bootstrap] = await Promise.all([getGame(), getBootstrap()]);
    const gw = game.current_event ?? 0;
    const from = Math.max(SPOTS_UNTIL + 1, gw - SPOT_ROUNDS + 1);
    await Promise.all(Array.from({ length: Math.max(0, gw - from + 1) }, (_, i) => from + i).map(async (n) => {
      const list = await cached(`spots:${n}`, n === gw ? 5 * MINUTE : 6 * HOUR, async () => loadSpots(await getLive(n, n === gw), bootstrap))
        .catch((err: unknown) => { console.error("[spots]", err); return []; });
      for (const [id, spot] of list) starts.set(id, [...(starts.get(id) ?? []), [n, spot]]);
    }));
  }
  return Object.fromEntries([...starts].flatMap(([id, list]) => { const s = summarizeSpots(list); return s ? [[id, s]] : []; }));
}

/** כל המשחקים של שחקן העונה, ומה נשאר לו. בהדגמה יש היסטוריה רק לשחקן אחד. */
export async function getDetails(id: number): Promise<PlayerDetails> {
  const [raw, { bootstrap }] = await Promise.all([DEMO ? demoHistory(id) : cached<RawHistory>(`/element-summary/${id}`, 5 * MINUTE), getNameIndex()]);
  return { games: readHistory(raw), schedule: readSchedule(raw, bootstrap) };
}

export async function getNameIndex(): Promise<Pick<RawBundle, "bootstrap" | "ownership">> {
  if (DEMO) return demoBundle();
  const [bootstrap, ownership] = await Promise.all([getBootstrap(), getOwnership()]);
  return { bootstrap, ownership };
}
