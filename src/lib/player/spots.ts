/** התפקיד המדויק על המגרש: בלם, קשר אחורי, כנף ועוד. לפי מה ששיחק בפתיחות האחרונות. פונקציות טהורות. */
import type { Pos } from "@/lib/types";

export type Spot = "cb" | "rb" | "lb" | "wb" | "dm" | "cm" | "am" | "rw" | "lw" | "st";
/** main: התפקיד הרגיל. times מתוך starts הפתיחות האחרונות. also: תפקידים ששיחק בהם לפחות פעמיים. */
export interface SpotInfo { main: Spot; times: number; starts: number; also: Spot[] }
export type Spots = Record<number, SpotInfo>;
/** פתיחה אחת: המחזור והתפקיד */
export type Start = [gw: number, spot: Spot];

/**
 * מסימון של ESPN לתפקיד. אותו סימון אומר דבר אחר בכל מערך:
 * LM ו-RM הם שני הקשרים האחוריים ב-4-2-3-1, קשרים מרכזיים ב-4-3-3, מגני כנף כששלושה בהגנה, וכנפיים ב-4-4-2.
 */
export function spotOf(pos: string, formation: string): Spot | null {
  const back = Number(formation[0]);
  if (/^CD|^CB/.test(pos)) return "cb";
  if (/WB$/.test(pos)) return "wb";
  if (/^[LR]B$/.test(pos)) return back === 5 ? "wb" : pos === "LB" ? "lb" : "rb";
  if (pos === "DM" || pos === "SW") return "dm";
  if (/^CM/.test(pos)) return "cm";
  if (/^[LR]M$/.test(pos)) {
    if (formation === "4-2-3-1") return "dm";
    if (/^4-3-/.test(formation)) return "cm";
    if (back === 3) return "wb";
    return pos === "LM" ? "lw" : "rw";
  }
  if (pos === "AM") return "am";
  if (/^(AM-L|LF|LW)$/.test(pos)) return "lw";
  if (/^(AM-R|RF|RW)$/.test(pos)) return "rw";
  // שני שחקנים מאחורי חלוץ אחד
  if (/^CF-/.test(pos)) return /-2-1$/.test(formation) ? "am" : "st";
  if (/^(F|CF|ST)$/.test(pos)) return "st";
  return null; // D או M בלי פירוט
}

const RECENT_STARTS = 8;

/** התפקיד הנפוץ בפתיחות האחרונות. בשוויון, מה ששיחק לאחרונה. */
export function summarizeSpots(all: Start[]): SpotInfo | null {
  const last = all.toSorted((a, b) => b[0] - a[0]).slice(0, RECENT_STARTS).map(([, spot]) => spot);
  const counts = [...Map.groupBy(last, (s) => s)].map(([spot, l]) => ({ spot, n: l.length })).sort((a, b) => b.n - a.n);
  const top = counts[0];
  return top ? { main: top.spot, times: top.n, starts: last.length, also: counts.slice(1).filter((c) => c.n >= 2).map((c) => c.spot) } : null;
}

/** השם המלא, והקצר לסימון על המגרש. שומר על העמדה ב-FPL, כי לפיה עושים חילופים. */
const NAMES: Record<Pos, Partial<Record<Spot, [full: string, short: string]>>> = {
  1: {},
  2: { cb: ["בלם", "בלם"], rb: ["מגן ימני", "ימני"], lb: ["מגן שמאלי", "שמאלי"], wb: ["מגן כנף", "כנף"], rw: ["מגן בעמדת כנף", "כנף"], lw: ["מגן בעמדת כנף", "כנף"], dm: ["מגן בקישור", "קישור"], cm: ["מגן בקישור", "קישור"] },
  3: { dm: ["קשר אחורי", "אחורי"], cm: ["קשר מרכזי", "מרכזי"], am: ["קשר התקפי", "התקפי"], rw: ["קשר כנף ימין", "כנף"], lw: ["קשר כנף שמאל", "כנף"], wb: ["קשר כנף אחורי", "כנף"], st: ["קשר בעמדת חלוץ", "חלוץ"], cb: ["קשר בהגנה", "הגנה"], rb: ["קשר בהגנה", "הגנה"], lb: ["קשר בהגנה", "הגנה"] },
  4: { rw: ["חלוץ כנף ימין", "כנף"], lw: ["חלוץ כנף שמאל", "כנף"], am: ["חלוץ שני", "חלוץ"] },
};
export const spotName = (type: Pos, spot: Spot | undefined, short = false): string | undefined => (spot && NAMES[type][spot]?.[short ? 1 : 0]);

const PLAIN: Record<Spot, string> = {
  cb: "בלם", rb: "מגן ימני", lb: "מגן שמאלי", wb: "מגן כנף", dm: "קשר אחורי", cm: "קשר מרכזי", am: "קשר התקפי", rw: "כנף ימין", lw: "כנף שמאל", st: "חלוץ מרכזי",
};
export const spotDetail = (s: SpotInfo) =>
  `${PLAIN[s.main]}, ${s.starts === 1 ? "בפתיחה האחרונה" : s.times === s.starts ? `בכל ${s.starts} הפתיחות האחרונות` : `ב-${s.times} מ-${s.starts} הפתיחות האחרונות`}${s.also.length ? `. גם ${s.also.map((x) => PLAIN[x]).join(", ")}` : ""}`;
