import { canPlay, isBack } from "./availability";
import { buildRace, buildUpdates } from "./insights";
import { bestLineup, total } from "./lineup";
import { buildRounds } from "./moves";
import { ownerMap } from "./ownership";
import { recentGames, recentShare } from "./role";
import { buildRound } from "./round";
import { dutiesByPlayer, dutyValue, setPieceTeams } from "./set-pieces";
import { upcomingByTeam } from "./strength";
import { liveTransfers, type LiveTransfer } from "./live-transfers";
import { isRisky, loanedFrom } from "./transfers";
import type { Market, Pos, Rated, RawBundle, RawElement, Recommendation, RoundPicks, Upcoming } from "./types";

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
    transferIds: Object.fromEntries([...transfers].map(([id, t]) => [t.name, id])),
    updates: buildUpdates(raw, owner, transfers),
    race: buildRace(raw, owner),
    rounds: buildRounds(raw),
    setPieces: setPieceTeams(raw).map(({ acting: _, ...t }) => t),
    freeTakers: active.filter((e) => isFree(e) && (canPlay(e.status) || e.status === "n") && dutyValue(duties.get(e.id) ?? []) > 0)
      .map((e) => ({ id: e.id, score: rate(e).score })).sort((a, b) => b.score - a.score).map((x) => x.id),
  };
}

/** השחקן החלש שלי באותה עמדה, אם ההמלצה באמת עדיפה עליו */
export function replacementFor(rec: Recommendation, mine: Market["mine"], keep: number[]): number | null {
  const worst = mine.filter((m) => m.type === rec.type && !keep.includes(m.id)).sort((a, b) => a.score - b.score)[0];
  return worst && rec.score > worst.score * 1.15 ? worst.id : null;
}

/** את מי להוציא בשביל מחזור אחד: רק מי שגם לטווח של שלושה משחקים לא טוב ממנו בהרבה */
export function roundReplacement(rec: RoundPicks["free"][number], mine: RoundPicks["mine"], keep: number[]): number | null {
  const worst = mine.filter((m) => m.type === rec.type && !keep.includes(m.id) && m.overall <= rec.overall * 1.1).sort((a, b) => a.score - b.score)[0];
  return worst && rec.score > worst.score * 1.15 ? worst.id : null;
}

export interface Swap { rec: RoundPicks["free"][number]; out: number; /** בכמה ההרכב הכי חזק שלי עולה */ gain: number }

const MIN_GAIN = 0.3;
/** החילופים שהכי מחזקים את ההרכב שלי במחזור אחד, אחד אחרי השני. מי שרק ישב על הספסל לא נחשב. */
export function roundSwaps(r: RoundPicks, keep: number[], limit = 3): { swaps: Swap[]; squad: Rated[] } {
  let squad: RoundPicks["mine"] = r.mine;
  const swaps: Swap[] = [];
  const strength = (list: Rated[]) => { const l = bestLineup(list); return l ? total(l.xi) : 0; };
  while (swaps.length < limit) {
    const now = strength(squad);
    const best = r.free.filter((f) => !squad.some((m) => m.id === f.id)).flatMap((rec) =>
      squad.filter((m) => m.type === rec.type && !keep.includes(m.id) && m.overall <= rec.overall * 1.1 && !swaps.some((s) => s.rec.id === m.id))
        .map((m) => { const after = [...squad.filter((x) => x !== m), rec]; return { rec, out: m, after, gain: strength(after) - now }; }))
      // חיזוק זהה: מוותרים על מי שפחות שווה גם בהמשך
      .sort((a, b) => b.gain - a.gain || a.out.overall - b.out.overall)[0];
    if (!best || best.gain < MIN_GAIN) break;
    swaps.push({ rec: best.rec, out: best.out.id, gain: best.gain });
    squad = best.after;
  }
  return { swaps, squad };
}

export interface HotPick {
  rec: Recommendation;
  out: number;
  /** בכמה הציון שלו גבוה ממי שיוצא */
  gain: number;
  /** מנג'רים שלפניי בתור וגם צריכים את העמדה הזאת */
  ahead: number[];
}

/** ההחלפות הכי משתלמות עכשיו, כל אחת במקום שחקן אחר שלי */
export function hotPicks(m: Market, me: number, keep: number[], limit = 3): HotPick[] {
  const before = m.race.slice(0, Math.max(0, m.race.findIndex((r) => r.entryId === me)));
  const all = m.recommended.flatMap((rec) => {
    const out = replacementFor(rec, m.mine, keep);
    if (out === null) return [];
    const current = m.mine.find((x) => x.id === out)!.score;
    return [{ rec, out, gain: rec.score - current, ahead: before.filter((r) => r.needs.includes(rec.type)).map((r) => r.entryId) }];
  }).sort((a, b) => b.gain - a.gain);
  const used = new Set<number>();
  return all.filter((h) => !used.has(h.out) && used.add(h.out)).slice(0, limit);
}
