import type { Pos, Rated } from "@/lib/types";
import { validShape } from "./autosub";

export interface Lineup {
  /** 11 הפותחים, מהשוער לחלוצים */
  xi: Rated[];
  /** שחקני השדה בספסל, לפי סדר העלייה */
  bench: Rated[];
  keeper: Rated | null;
}

const byScore = (a: Rated, b: Rated) => b.score - a.score;
const SHAPES = [3, 4, 5].flatMap((d) => [2, 3, 4, 5].flatMap((m) => { const f = 10 - d - m; return f >= 1 && f <= 3 ? [[d, m, f] as const] : []; }));
export const total = (list: Rated[]) => list.reduce((n, p) => n + p.score, 0);

/** מי עדיף על הנייר. קרוב מדי: צמוד. */
export function edge(mine: number, rival: number): "אתה עדיף" | "היריב עדיף" | "זה צמוד" {
  const share = mine / Math.max(1e-9, mine + rival);
  return share >= 0.525 ? "אתה עדיף" : share <= 0.475 ? "היריב עדיף" : "זה צמוד";
}

/** ההרכב החוקי עם הציון הגבוה ביותר. null כשהסגל לא מאפשר הרכב חוקי. */
export function bestLineup(squad: Rated[]): Lineup | null {
  const line = (type: Pos) => squad.filter((p) => p.type === type).sort(byScore);
  const [keepers, def, mid, fwd] = [line(1), line(2), line(3), line(4)];
  const options = SHAPES.map(([d, m, f]) => [...keepers.slice(0, 1), ...def.slice(0, d), ...mid.slice(0, m), ...fwd.slice(0, f)])
    .filter((xi) => xi.length === 11 && validShape(xi.map((p) => p.type)));
  const xi = options.sort((a, b) => total(b) - total(a))[0];
  if (!xi) return null;
  const rest = squad.filter((p) => !xi.includes(p)).sort(byScore);
  return { xi, bench: rest.filter((p) => p.type !== 1), keeper: rest.find((p) => p.type === 1) ?? null };
}
