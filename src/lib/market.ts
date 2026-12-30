import { moveFor, WINDOW } from "./january";
import { dutiesByPlayer, dutyValue, setPieceTeams } from "./set-pieces";
import { easeOf, teamStrength } from "./strength";
import type { Market, Pos, RawBundle, RawElement, Recommendation } from "./types";

/** מתחת לזה זה מילוי ספסל, לא המלצה */
const MIN_SCORE = 1;
const PER_POSITION = 6;

/**
 * ציון לשחקן: בעיקר הכושר של החודש האחרון, אחר כך הממוצע העונתי,
 * ועוד קצת למי שבועט כדורים נייחים, לפי כמה הוא על הדשא. מתוקן לפי כמה הוא משחק ולפי שלושת המשחקים הבאים.
 */
export function buildMarket(raw: RawBundle, entryId: number): Market {
  const { bootstrap, ownership } = raw;
  const strength = teamStrength(bootstrap);
  const owner = new Map(ownership.element_status.map((o) => [o.element, o.owner]));
  const games = Math.max(1, Math.round(Math.max(0, ...bootstrap.elements.map((e) => e.minutes ?? 0)) / 90));

  const next = new Map<number, [opponent: number, home: boolean][]>();
  for (const [, list] of Object.entries(bootstrap.fixtures ?? {}).sort(([a], [b]) => Number(a) - Number(b))) {
    for (const f of list) {
      next.set(f.team_h, [...(next.get(f.team_h) ?? []), [f.team_a, true]]);
      next.set(f.team_a, [...(next.get(f.team_a) ?? []), [f.team_h, false]]);
    }
  }

  const duties = dutiesByPlayer(raw);
  const teamName = new Map(bootstrap.teams.map((t) => [t.id, t.short_name]));

  const rate = (e: RawElement) => {
    const form = Number(e.form);
    const minutes = Math.min(1, (e.minutes ?? 0) / (games * 90));
    const eases = (next.get(e.team) ?? []).slice(0, 3).map(([opp, home]) => {
      const x = easeOf(strength, opp, home);
      return e.element_type <= 2 ? x.easeDef : x.easeAtk;
    });
    const ease = eases.length ? eases.reduce((a, b) => a + b, 0) / eases.length : 0;
    // n: לא כשיר למשחק הקרוב בלבד, למשל מושאל שלא יכול לשחק נגד הקבוצה שלו
    const available = { a: 1, n: 0.75, d: 0.6 }[e.status] ?? 0;
    const score = (0.55 * form + 0.45 * (e.total_points / games) + dutyValue(duties.get(e.id) ?? []) * minutes) * (0.6 + 0.4 * minutes) * (1 + 0.4 * ease) * available;
    return { score, form, minutes, ease, starts: (e.starts ?? 0) / games };
  };

  const recommend = (e: RawElement): Recommendation => {
    const r = rate(e);
    const pros: string[] = [];
    const cons: string[] = [];
    if (r.form >= 4) pros.push("בכושר גבוה");
    if (r.starts >= 0.85) pros.push("פותח קבוע");
    else if (r.starts < 0.3) cons.push("כמעט לא פותח");
    else if (r.minutes < 0.6 && r.form >= 3.5) pros.push("משחק יותר לאחרונה");
    if (r.ease >= 0.12) pros.push("משחקים נוחים");
    else if (r.ease <= -0.18) cons.push("משחקים קשים");
    if (e.status === "d") cons.push("בספק");
    if (e.status === "n") cons.push("לא משחק במחזור הבא");
    return { id: e.id, type: e.element_type as Pos, score: r.score, pros, cons };
  };

  const isFree = (e: RawElement) => owner.has(e.id) && owner.get(e.id) === null;
  const active = bootstrap.elements.filter((e) => e.status !== "u");
  return {
    recommended: ([1, 2, 3, 4] as Pos[]).flatMap((type) =>
      active.filter((e) => e.element_type === type && isFree(e)).map(recommend)
        .filter((r) => r.score >= MIN_SCORE).sort((a, b) => b.score - a.score).slice(0, PER_POSITION)),
    mine: bootstrap.elements.filter((e) => owner.get(e.id) === entryId)
      .map((e) => ({ id: e.id, type: e.element_type as Pos, score: rate(e).score })),
    newcomers: active.filter((e) => (e.added ?? "") >= WINDOW.opens.slice(0, 10)).sort((a, b) => b.added!.localeCompare(a.added!)).map((e) => e.id),
    moves: Object.fromEntries(bootstrap.elements.flatMap((e) => {
      const m = moveFor({ name: e.web_name, fullName: `${e.first_name} ${e.second_name}`, team: teamName.get(e.team) ?? "" });
      return m ? [[m.name, e.id]] : [];
    })),
    setPieces: setPieceTeams(raw).map(({ acting: _, ...t }) => t),
    freeTakers: active.filter((e) => isFree(e) && (e.status === "a" || e.status === "d" || e.status === "n") && dutyValue(duties.get(e.id) ?? []) > 0)
      .map((e) => ({ id: e.id, score: rate(e).score })).sort((a, b) => b.score - a.score).map((x) => x.id),
  };
}

/** השחקן החלש שלי באותה עמדה, אם ההמלצה באמת עדיפה עליו */
export function replacementFor(rec: Recommendation, mine: Market["mine"], keep: number[]): number | null {
  const worst = mine.filter((m) => m.type === rec.type && !keep.includes(m.id)).sort((a, b) => a.score - b.score)[0];
  return worst && rec.score > worst.score * 1.15 ? worst.id : null;
}
