import { buildRace, buildUpdates } from "@/lib/league/insights";
import { buildRounds } from "@/lib/league/moves";
import { ownerMap } from "@/lib/league/ownership";
import { buildRound } from "@/lib/league/round";
import { upcomingByTeam } from "@/lib/league/strength";
import { canPlay, isBack } from "@/lib/player/availability";
import { recentGames, recentShare } from "@/lib/player/role";
import { dutiesByPlayer, dutyValue, setPieceTeams } from "@/lib/player/set-pieces";
import { liveTransfers } from "@/lib/transfers/live-transfers";
import { isRisky, loanedFrom } from "@/lib/transfers/transfers";
import { reasonsFor } from "./reasons";
import type { LiveTransfer, Market, Pos, Rated, RawBundle, RawElement, Recommendation, RoundPicks, Upcoming } from "@/lib/types";

/** מתחת לזה זה מילוי ספסל, לא המלצה */
const MIN_SCORE = 1;
const PER_POSITION = 6;
const PER_ROUND = 4;

/**
 * ציון לשחקן: בעיקר הכושר של החודש האחרון, אחר כך הממוצע העונתי,
 * ועוד קצת למי שבועט כדורים נייחים, לפי כמה הוא על הדשא. מתוקן לפי כמה הוא משחק ולפי שלושת המשחקים הבאים.
 * only: מחזור אחד רחוק יותר, שהמשחקים שלו נטענו בנפרד.
 */
export function buildMarket(raw: RawBundle, entryId: number, known?: LiveTransfer[], only?: number): Market {
  const { bootstrap, ownership } = raw;
  const owner = ownerMap(ownership);
  const games = Math.max(1, Math.round(Math.max(0, ...bootstrap.elements.map((e) => e.minutes ?? 0)) / 90));
  const next = upcomingByTeam(bootstrap);
  const duties = dutiesByPlayer(raw);
  const teamName = new Map(bootstrap.teams.map((t) => [t.id, t.short_name]));
  const named = (e: RawElement) => ({ name: e.web_name, fullName: `${e.first_name} ${e.second_name}`, team: teamName.get(e.team) ?? "" });
  const transfers = new Map((known ?? liveTransfers([], bootstrap, Date.now())).flatMap((t) => (t.id === null ? [] : [[t.id, t] as const])));
  const parents = new Map(bootstrap.elements.flatMap((e) => { const from = loanedFrom(named(e)); return from ? [[e.id, from] as const] : []; }));
  const nextGw = raw.game.next_event;
  const recent = recentGames(raw);

  /** כמה הוא טוב כשהוא משחק, בלי קשר ליריבות */
  const base = (e: RawElement) => {
    const season = Math.min(1, (e.minutes ?? 0) / (games * 90));
    const last = recent(e);
    // מי שאיבד את המקום או חזר אליו: האחרונים שווים כמו כל העונה
    const minutes = last?.length ? (season + recentShare(last)) / 2 : season;
    const quality = 0.55 * Number(e.form) + 0.45 * (e.total_points / games) + dutyValue(duties.get(e.id) ?? []) * minutes;
    return { minutes, quality: quality * (0.6 + 0.4 * minutes) };
  };
  const easeFor = (e: RawElement, u: Upcoming) => (e.element_type <= 2 ? u.easeDef : u.easeAtk);
  const blocked = (e: RawElement, u: Upcoming) => parents.get(e.id) === u.opponent;
  /** תרומה של משחק אחד: קושי, או אפס למושאל נגד הקבוצה שלו */
  const worth = (e: RawElement, u: Upcoming) => (blocked(e, u) ? 0 : 1 + 0.4 * easeFor(e, u));
  const doubt = (e: RawElement) => 0.8 * ((e.chance_of_playing_next_round ?? 75) / 100);

  /** שלושת המשחקים הבאים, להחלטות על חילופים */
  const rate = (e: RawElement) => {
    const { quality } = base(e);
    const list = (next[e.team] ?? []).slice(0, 3);
    const mean = (pick: (u: Upcoming) => number, empty: number) => (list.length ? list.reduce((n, u) => n + pick(u), 0) / list.length : empty);
    // n: לא כשיר למשחק הקרוב בלבד. אם זה בגלל השאלה, זה כבר נספר ב-worth
    const available = { a: 1, n: list.some((u) => blocked(e, u)) ? 1 : 0.75, d: doubt(e) }[e.status] ?? 0;
    return { score: quality * mean((u) => worth(e, u), 1) * available, form: Number(e.form), ease: mean((u) => easeFor(e, u), 0) };
  };

  /** רק המחזור הבא, להרכב. בלי משחק: אפס, שני משחקים: סכום. */
  const rateRound = (e: RawElement, gw: number | null): Rated => {
    // הספק הוא לגבי המשחק הקרוב. למחזור מאוחר יותר סומכים על תאריך החזרה, אם יש.
    const available = (u: Upcoming) => (gw === nextGw ? { a: 1, d: doubt(e) }[e.status] ?? 0 : { a: 1, d: 0.9, n: 1 }[e.status] ?? (isBack(e, u.kickoff) ? 0.8 : 0));
    const list = (next[e.team] ?? []).filter((u) => u.gw === gw);
    return { id: e.id, type: e.element_type as Pos, score: base(e).quality * list.reduce((n, u) => n + available(u) * worth(e, u), 0) };
  };
  const rateNext = (e: RawElement) => rateRound(e, nextGw);

  const recommend = (e: RawElement): Recommendation => {
    const r = rate(e);
    const pros: string[] = [];
    const cons: string[] = [];
    if (r.form >= 4) pros.push("בכושר גבוה");
    if (r.ease >= 0.12) pros.push("משחקים נוחים");
    else if (r.ease <= -0.18) cons.push("משחקים קשים");
    if (e.status === "d") cons.push("בספק");
    const barred = (next[e.team] ?? []).slice(0, 3).find((u) => blocked(e, u));
    if (barred) cons.push(`לא משחק במחזור ${barred.gw}, מושאל מ-${barred.opponent}`);
    else if (e.status === "n") cons.push("לא משחק במחזור הבא");
    const transfer = transfers.get(e.id);
    if (transfer && isRisky(transfer.stage)) cons.push("עלול לעבור קבוצה");
    return { id: e.id, type: e.element_type as Pos, score: r.score, pros, cons };
  };

  /** מי הכי כדאי במחזור מסוים, לפי היריבה שלו באותו שבוע */
  const picksFor = (gw: number): RoundPicks => {
    const free = active.filter(isFree).map((e) => {
      const list = (next[e.team] ?? []).filter((u) => u.gw === gw);
      const pros: string[] = [];
      const cons: string[] = [];
      if (list.length > 1) pros.push(`${list.length} משחקים במחזור`);
      if (Number(e.form) >= 4) pros.push("בכושר גבוה");
      if (e.status === "d" && gw === nextGw) cons.push("בספק");
      if (!canPlay(e.status) && e.status !== "n") cons.push("אמור לחזור עד אז");
      const transfer = transfers.get(e.id);
      if (transfer && isRisky(transfer.stage)) cons.push("עלול לעבור קבוצה");
      return { ...rateRound(e, gw), overall: rate(e).score, pros, cons };
    }).filter((r) => r.score >= MIN_SCORE).sort((a, b) => b.score - a.score);
    const { opponentEntryId: rivalId, waivers, deadline } = buildRound(gw, [], bootstrap, raw.league, entryId);
    return {
      gw, rivalId, waivers, deadline,
      rival: rivalId === null ? [] : bootstrap.elements.filter((e) => owner.get(e.id) === rivalId).map((e) => rateRound(e, gw)),
      games: Object.fromEntries(Object.entries(next).map(([team, list]) => [team, list.filter((u) => u.gw === gw)])),
      free: ([1, 2, 3, 4] as Pos[]).flatMap((type) => free.filter((r) => r.type === type).slice(0, PER_ROUND)),
      mine: bootstrap.elements.filter((e) => owner.get(e.id) === entryId).map((e) => ({ ...rateRound(e, gw), overall: rate(e).score })),
    };
  };

  const isFree = (e: RawElement) => owner.has(e.id) && owner.get(e.id) === null;
  const active = bootstrap.elements.filter((e) => e.status !== "u");
  const gws = only !== undefined ? [only] : [...new Set(Object.values(next).flat().map((u) => u.gw))].filter((gw) => gw >= (nextGw ?? Infinity)).sort((a, b) => a - b).slice(0, 3);

  const squads: Market["squads"] = {};
  for (const e of bootstrap.elements) {
    const entry = owner.get(e.id);
    if (entry) (squads[entry] ??= []).push(rateNext(e));
  }

  const reasons: Market["reasons"] = Object.fromEntries(bootstrap.elements.filter((e) => owner.get(e.id) === entryId).map((e) => {
    const transfer = transfers.get(e.id);
    return [e.id, reasonsFor({
      e, games: (next[e.team] ?? []).filter((u) => u.gw === nextGw), ease: (u) => easeFor(e, u), blocked: (u) => blocked(e, u),
      average: e.total_points / games, recent: recent(e), duties: duties.get(e.id) ?? [], moving: !!transfer && isRisky(transfer.stage),
    })];
  }));

  return {
    byRound: gws.map(picksFor),
    calendar: [...new Set([...raw.league.matches.map((m) => m.event), ...gws])].filter((gw) => nextGw !== null && gw >= nextGw).sort((x, y) => x - y)
      .map((gw) => ({ gw, rivalId: buildRound(gw, [], bootstrap, raw.league, entryId).opponentEntryId })),
    recommended: ([1, 2, 3, 4] as Pos[]).flatMap((type) =>
      active.filter((e) => e.element_type === type && isFree(e)).map(recommend)
        .filter((r) => r.score >= MIN_SCORE).sort((a, b) => b.score - a.score).slice(0, PER_POSITION)),
    mine: bootstrap.elements.filter((e) => owner.get(e.id) === entryId)
      .map((e) => ({ id: e.id, type: e.element_type as Pos, score: rate(e).score })),
    squads,
    reasons,
    transferIds: Object.fromEntries([...transfers].map(([id, t]) => [t.name, id])),
    updates: buildUpdates(raw, owner, transfers),
    race: buildRace(raw, owner),
    rounds: buildRounds(raw),
    setPieces: setPieceTeams(raw).map(({ acting: _, ...t }) => t),
    freeTakers: active.filter((e) => isFree(e) && (canPlay(e.status) || e.status === "n") && dutyValue(duties.get(e.id) ?? []) > 0)
      .map((e) => ({ id: e.id, score: rate(e).score })).sort((a, b) => b.score - a.score).map((x) => x.id),
  };
}
