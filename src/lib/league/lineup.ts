import { shareOf, sumOf } from "@/lib/math";
import type { Pos, Rated } from "@/lib/types";
import { validShape } from "./autosub";

export interface Lineup {
  /** 11 הפותחים, מהשוער לחלוצים */
  xi: Rated[];
  /** שחקני השדה בספסל, לפי סדר העלייה */
  bench: Rated[];
  keeper: Rated | null;
}

export const byScore = (a: Pick<Rated, "score">, b: Pick<Rated, "score">) => b.score - a.score;
/** מי שהכי שווה בהרכב */
export const threats = (xi: Rated[], n = 3) => xi.toSorted(byScore).slice(0, n);
const SHAPES = [3, 4, 5].flatMap((d) => [2, 3, 4, 5].flatMap((m) => { const f = 10 - d - m; return f >= 1 && f <= 3 ? [[d, m, f] as const] : []; }));
export const total = (list: Rated[]) => sumOf(list, (p) => p.score);

/** מי עדיף על הנייר. קרוב מדי: צמוד. */
export function edge(mine: number, rival: number): "אתה עדיף" | "היריב עדיף" | "זה צמוד" {
  const share = shareOf(mine, rival);
  return share >= 0.525 ? "אתה עדיף" : share <= 0.475 ? "היריב עדיף" : "זה צמוד";
}

/** ההרכב הכי טוב בכל מערך חוקי, החזק ראשון */
function options(squad: Rated[]): Rated[][] {
  const line = (type: Pos) => squad.filter((p) => p.type === type).sort(byScore);
  const [keepers, def, mid, fwd] = [line(1), line(2), line(3), line(4)];
  return SHAPES.map(([d, m, f]) => [...keepers.slice(0, 1), ...def.slice(0, d), ...mid.slice(0, m), ...fwd.slice(0, f)])
    .filter((xi) => xi.length === 11 && validShape(xi.map((p) => p.type)))
    .sort((a, b) => total(b) - total(a));
}

/** ההרכב החוקי עם הציון הגבוה ביותר. null כשהסגל לא מאפשר הרכב חוקי. */
export function bestLineup(squad: Rated[]): Lineup | null {
  const xi = options(squad)[0];
  if (!xi) return null;
  const rest = squad.filter((p) => !xi.includes(p)).sort(byScore);
  return { xi, bench: rest.filter((p) => p.type !== 1), keeper: rest.find((p) => p.type === 1) ?? null };
}

/** פער קטן מזה בציון הוא לא הכרעה */
export const CLOSE = 0.3;
export const shapeOf = (xi: Rated[]) => ([2, 3, 4] as Pos[]).map((t) => xi.filter((p) => p.type === t).length).join("-");

/** מי נשקל במקומו, ובכמה הפער. לפותח: המחליף הכי טוב שמותר. לספסל: הפותח הכי חלש שהיה יכול לפנות לו מקום. */
export interface Choice { other: Rated | null; gap: number }

export function choices({ xi, bench, keeper }: Lineup): Map<number, Choice> {
  const out = new Map<number, Choice>();
  const reserve = keeper ? [...bench, keeper] : bench;
  const legal = (gone: Rated, come: Rated) => validShape([...xi.filter((p) => p !== gone), come].map((p) => p.type));
  for (const p of xi) {
    const other = reserve.filter((c) => legal(p, c)).sort(byScore)[0] ?? null;
    out.set(p.id, { other, gap: other ? p.score - other.score : 0 });
  }
  for (const c of reserve) {
    const other = xi.filter((p) => legal(p, c)).sort(byScore).at(-1) ?? null;
    out.set(c.id, { other, gap: other ? other.score - c.score : 0 });
  }
  return out;
}

/** המערך השני הכי טוב: כמה הוא פחות, ומי היה נכנס ויוצא */
export function runnerUp(squad: Rated[]): { shape: string; gap: number; enter: Rated[]; leave: Rated[] } | null {
  const [best, second] = options(squad);
  if (!best || !second) return null;
  return { shape: shapeOf(second), gap: total(best) - total(second), enter: second.filter((p) => !best.includes(p)), leave: best.filter((p) => !second.includes(p)) };
}
