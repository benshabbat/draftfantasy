import { LINES } from "@/lib/format";
import { buildRace, buildUpdates } from "@/lib/league/insights";
import { byScore } from "@/lib/league/lineup";
import { buildRounds } from "@/lib/league/moves";
import { ownerMap } from "@/lib/league/ownership";
import { hasLeft, namedIn } from "@/lib/league/raw";
import { buildRound, waiverRan } from "@/lib/league/round";
import { easeFor, upcomingByTeam } from "@/lib/league/strength";
import { sumOf } from "@/lib/math";
import { canPlay, isBack } from "@/lib/player/availability";
import { expecter } from "@/lib/player/expected";
import { benchChance, recentGames, recentShare, startChance } from "@/lib/player/role";
import { dutiesByPlayer, dutyValue, setPieceTeams } from "@/lib/player/set-pieces";
import { liveTransfers } from "@/lib/transfers/live-transfers";
import { isLeaving, isRisky, loanedFrom, riskOf } from "@/lib/transfers/transfers";
import { caseOf, HIGH_FORM, withNews } from "./reasons";
import type { LiveTransfer, Market, Pos, Rated, RawBundle, RawElement, Recommendation, RoundPicks, TeamNews, Upcoming } from "@/lib/types";

/** מתחת לזה זה מילוי ספסל, לא המלצה. למחזור אחד זה בנקודות צפויות, ומי שפותח מביא לפחות כך. */
const MIN_SCORE = 1;
const MIN_POINTS = 2;
const PER_POSITION = 6;
const PER_ROUND = 4;

/**
 * למחזור אחד, וגם להרכב: כמה נקודות כל שחקן צפוי להביא. קודם מי יפתח, לפי החדשות, ואז הסטטיסטיקה שלו ושל היריבה.
 * לחילופים, לשלושה משחקים: בעיקר הכושר של החודש האחרון, אחר כך הממוצע העונתי,
 * ועוד קצת למי שבועט כדורים נייחים, לפי כמה הוא על הדשא. מתוקן לפי כמה הוא משחק ולפי היריבות.
 * only: מחזור אחד רחוק יותר, שהמשחקים שלו נטענו בנפרד. lineups: מי צפוי לפתוח לפי החדשות.
 */
export function buildMarket(raw: RawBundle, entryId: number, { known, lineups, only, now = new Date().toISOString() }: { known?: LiveTransfer[]; lineups?: TeamNews; only?: number; now?: string } = {}): Market {
  const { bootstrap, ownership } = raw;
  const owner = ownerMap(ownership);
  const games = Math.max(1, Math.round(Math.max(0, ...bootstrap.elements.map((e) => e.minutes ?? 0)) / 90));
  const next = upcomingByTeam(bootstrap);
  const duties = dutiesByPlayer(raw);
  const named = namedIn(bootstrap);
  const transfers = new Map((known ?? liveTransfers([], bootstrap, Date.parse(now))).flatMap((t) => (t.id === null ? [] : [[t.id, t] as const])));
  const parents = new Map(bootstrap.elements.flatMap((e) => { const from = loanedFrom(named(e)); return from ? [[e.id, from] as const] : []; }));
  const nextGw = raw.game.next_event;
  const recent = recentGames(raw);
  const { inGame, typical } = expecter(bootstrap, recent);
  const told = new Map(lineups && lineups.gw === nextGw ? lineups.players.map((p) => [p.id, p] as const) : []);

  const active = bootstrap.elements.filter((e) => !hasLeft(e));
  const isFree = (e: RawElement) => owner.has(e.id) && owner.get(e.id) === null;
  const round = (gw: number) => buildRound(gw, [], bootstrap, raw.league, entryId);
  const locked = new Set(nextGw !== null && waiverRan(round(nextGw), now) ? ownership.element_status.filter((o) => o.status === "l").map((o) => o.element) : []);
  const squadOf = (entry: number) => bootstrap.elements.filter((e) => owner.get(e.id) === entry);
  /** שלושת המשחקים הבאים של הקבוצה, והמשחקים שלה במחזור אחד */
  const soon = (e: RawElement) => (next[e.team] ?? []).slice(0, 3);
  const inRound = (e: RawElement, gw: number | null) => (next[e.team] ?? []).filter((u) => u.gw === gw);
  /** המעבר שעוד לפניו, אם יש. מי שכבר בקבוצה החדשה סיים לעבור. */
  const moving = (e: RawElement) => { const t = transfers.get(e.id); return t && isRisky(t.stage) && t.to !== named(e).team ? t : undefined; };

  /** כמה הוא טוב כשהוא משחק, בלי קשר ליריבות */
  const base = (e: RawElement) => {
    const season = Math.min(1, (e.minutes ?? 0) / (games * 90));
    const last = recent(e);
    // מי שאיבד את המקום או חזר אליו: האחרונים שווים כמו כל העונה
    const minutes = last?.length ? (season + recentShare(last)) / 2 : season;
    const quality = 0.55 * Number(e.form) + 0.45 * (e.total_points / games) + dutyValue(duties.get(e.id) ?? []) * minutes;
    return { minutes, quality: quality * (0.6 + 0.4 * minutes) };
  };
  const blocked = (e: RawElement, u: Upcoming) => parents.get(e.id) === u.opponent;
  /** תרומה של משחק אחד: קושי, או אפס למושאל נגד הקבוצה שלו */
  const worth = (e: RawElement, u: Upcoming) => (blocked(e, u) ? 0 : 1 + 0.4 * easeFor(e.element_type, u));
  const doubt = (e: RawElement) => 0.8 * ((e.chance_of_playing_next_round ?? 75) / 100);

  /** שלושת המשחקים הבאים, להחלטות על חילופים */
  const rate = (e: RawElement) => {
    const { quality } = base(e);
    const list = soon(e);
    const mean = (pick: (u: Upcoming) => number, empty: number) => (list.length ? sumOf(list, pick) / list.length : empty);
    // n: לא כשיר למשחק הקרוב בלבד. אם זה בגלל השאלה, זה כבר נספר ב-worth
    const available = { a: 1, n: list.some((u) => blocked(e, u)) ? 1 : 0.75, d: doubt(e) }[e.status] ?? 0;
    return { score: quality * mean((u) => worth(e, u), 1) * available, form: Number(e.form), ease: mean((u) => easeFor(e.element_type, u), 0) };
  };

  /** מה צפוי ממנו במשחק אחד. FPL קובע אם הוא כשיר, החדשות אם הוא בהרכב, ובלי חדשות המשחקים האחרונים. */
  const outlook = (e: RawElement, u: Upcoming) => {
    const near = u.gw === nextGw;
    // הספק הוא לגבי המשחק הקרוב. למחזור מאוחר יותר סומכים על תאריך החזרה, אם יש.
    const fit = blocked(e, u) ? 0 : near ? { a: 1, d: (e.chance_of_playing_next_round ?? 75) / 100 }[e.status] ?? 0 : { a: 1, d: 0.9, n: 1 }[e.status] ?? (isBack(e, u.kickoff) ? 0.8 : 0);
    const last = recent(e);
    const usual = startChance(last, Math.min(1, (e.starts ?? 0) / games), near ? "next" : "later");
    const start = fit * withNews(near ? told.get(e.id)?.starts : undefined, usual);
    const x = inGame(e, u);
    return { ...x, u, start, points: start * x.full + (fit - start) * benchChance(last) * x.cameo };
  };
  /** רק מחזור אחד, להרכב. בלי משחק: אפס, שני משחקים: סכום. */
  const rateRound = (e: RawElement, gw: number | null): Rated => ({ id: e.id, type: e.element_type as Pos, score: sumOf(inRound(e, gw), (u) => outlook(e, u).points) });

  /** מי שמגיע לסף, הטוב ראשון, וכמה מהם בכל עמדה */
  const best = <T extends Rated>(list: T[], perLine: number, min: number) => {
    const good = list.filter((r) => r.score >= min).sort(byScore);
    return LINES.flatMap((type) => good.filter((r) => r.type === type).slice(0, perLine));
  };
  const notes = { form: "בכושר גבוה", doubt: "בספק" };
  /** המלצה, עם מה שתלוי בנעילה ובמעבר קבוצה */
  const offer = <T extends Rated>(e: RawElement, rated: T, pros: string[], cons: string[]) => {
    const t = moving(e);
    return { ...rated, pros, cons: t ? [...cons, riskOf(t)] : cons, later: locked.has(e.id), leaving: !!t && isLeaving(t) };
  };

  const recommend = (e: RawElement): Recommendation => {
    const r = rate(e);
    const pros: string[] = [];
    const cons: string[] = [];
    if (r.form >= HIGH_FORM) pros.push(notes.form);
    if (r.ease >= 0.12) pros.push("משחקים נוחים");
    else if (r.ease <= -0.18) cons.push("משחקים קשים");
    if (e.status === "d") cons.push(notes.doubt);
    const barred = soon(e).find((u) => blocked(e, u));
    if (barred) cons.push(`לא משחק במחזור ${barred.gw}, מושאל מ-${barred.opponent}`);
    else if (e.status === "n") cons.push("לא משחק במחזור הבא");
    return offer(e, { id: e.id, type: e.element_type as Pos, score: r.score }, pros, cons);
  };

  /** מי הכי כדאי במחזור מסוים, לפי היריבה שלו באותו שבוע */
  const picksFor = (gw: number): RoundPicks => {
    const rated = (e: RawElement) => ({ ...rateRound(e, gw), overall: rate(e).score });
    // מי שנעול לא יגיע למחזור הבא, אז הוא לא תופס מקום של מי שאפשר לקחת
    const free = active.filter((e) => isFree(e) && !(gw === nextGw && locked.has(e.id))).map((e) => {
      const many = inRound(e, gw).length;
      const pros: string[] = [];
      const cons: string[] = [];
      if (many > 1) pros.push(`${many} משחקים במחזור`);
      if (Number(e.form) >= HIGH_FORM) pros.push(notes.form);
      if (e.status === "d" && gw === nextGw) cons.push(notes.doubt);
      if (!canPlay(e.status) && e.status !== "n") cons.push("אמור לחזור עד אז");
      return offer(e, rated(e), pros, cons);
    });
    const { opponentEntryId: rivalId, waivers, deadline } = round(gw);
    return {
      gw, rivalId, waivers, deadline,
      rival: rivalId === null ? [] : squadOf(rivalId).map((e) => rateRound(e, gw)),
      games: Object.fromEntries(Object.entries(next).map(([team, list]) => [team, list.filter((u) => u.gw === gw)])),
      free: best(free, PER_ROUND, MIN_POINTS),
      mine: squadOf(entryId).map(rated),
    };
  };

  const gws = only !== undefined ? [only] : [...new Set(Object.values(next).flat().map((u) => u.gw))].filter((gw) => gw >= (nextGw ?? Infinity)).sort((a, b) => a - b).slice(0, 3);

  const squads: Market["squads"] = {};
  for (const e of bootstrap.elements) {
    const entry = owner.get(e.id);
    if (entry) (squads[entry] ??= []).push(rateRound(e, nextGw));
  }

  const cases: Market["cases"] = Object.fromEntries(squadOf(entryId).map((e) => {
    const list = inRound(e, nextGw).map((u) => outlook(e, u));
    return [e.id, caseOf({
      e, games: list, start: list[0]?.start ?? 0, parent: parents.get(e.id) ?? null, recent: recent(e), duties: duties.get(e.id) ?? [],
      told: told.get(e.id), transfer: moving(e), typical: typical(e),
    })];
  }));

  return {
    byRound: gws.map(picksFor),
    calendar: [...new Set([...raw.league.matches.map((m) => m.event), ...gws])].filter((gw) => nextGw !== null && gw >= nextGw).sort((x, y) => x - y)
      .map((gw) => ({ gw, rivalId: round(gw).opponentEntryId })),
    recommended: best(active.filter(isFree).map(recommend), PER_POSITION, MIN_SCORE),
    mine: squadOf(entryId).map((e) => ({ id: e.id, type: e.element_type as Pos, score: rate(e).score })),
    squads,
    cases,
    newsAt: told.size ? lineups!.at : null,
    transferIds: Object.fromEntries([...transfers].map(([id, t]) => [t.name, id])),
    updates: buildUpdates(raw, owner, transfers, [entryId, nextGw === null ? null : round(nextGw).opponentEntryId]),
    race: buildRace(raw, owner),
    rounds: buildRounds(raw),
    setPieces: setPieceTeams(raw).map(({ acting: _, ...t }) => t),
    freeTakers: active.filter((e) => isFree(e) && (canPlay(e.status) || e.status === "n") && dutyValue(duties.get(e.id) ?? []) > 0)
      .map((e) => ({ id: e.id, score: rate(e).score })).sort(byScore).map((x) => x.id),
  };
}
