/**
 * סמלים מקוריים לקבוצות: מגן בצבעי הקבוצה עם דוגמה גיאומטרית שונה לכל אחת.
 * אלה לא הסמלים הרשמיים. סמל משלכם אפשר לשים ב-public/teams (ראו README).
 */
export type Pattern = "plain" | "stripes" | "hoops" | "half" | "sash" | "chevron" | "cross" | "quarters" | "band" | "peak";
export interface Crest { a: string; b: string; pattern: Pattern }

const CRESTS: Record<string, Crest> = {
  ARS: { a: "#dc2433", b: "#f7f7f7", pattern: "chevron" }, AVL: { a: "#7b2142", b: "#9fd3f2", pattern: "half" },
  BOU: { a: "#d0222d", b: "#1b1b20", pattern: "stripes" }, BRE: { a: "#d9232e", b: "#f7f7f7", pattern: "hoops" },
  BHA: { a: "#1c62c9", b: "#f7f7f7", pattern: "stripes" }, CHE: { a: "#1f49bd", b: "#f7f7f7", pattern: "band" },
  COV: { a: "#6db9ea", b: "#1f3f73", pattern: "peak" }, CRY: { a: "#1f55b5", b: "#cc2a40", pattern: "stripes" },
  EVE: { a: "#2253b8", b: "#f7f7f7", pattern: "peak" }, FUL: { a: "#f7f7f7", b: "#25272d", pattern: "half" },
  HUL: { a: "#f0a02c", b: "#202024", pattern: "hoops" }, IPS: { a: "#2b63cc", b: "#f7f7f7", pattern: "cross" },
  LEE: { a: "#f7f7f7", b: "#f2c62f", pattern: "sash" }, LIV: { a: "#c01f31", b: "#1f8f7c", pattern: "band" },
  MCI: { a: "#86c1ea", b: "#f7f7f7", pattern: "sash" }, MUN: { a: "#d42a32", b: "#f7cf46", pattern: "quarters" },
  NEW: { a: "#202024", b: "#f7f7f7", pattern: "stripes" }, NFO: { a: "#d2242f", b: "#f7f7f7", pattern: "peak" },
  TOT: { a: "#f7f7f7", b: "#1a2550", pattern: "chevron" }, SUN: { a: "#d9232e", b: "#f7f7f7", pattern: "quarters" },
};

export const crestOf = (team: string): Crest => CRESTS[team] ?? { a: "#8ba3b8", b: "#f7f7f7", pattern: "plain" };

/** צבע קבוע לכל מנג'ר בליגה, לפי המקום שלו ברשימה. בלי הכחול והכתום של העימות. */
const MANAGER_COLORS = ["#08794a", "#8a35c9", "#a87400", "#c2185b", "#00838f", "#5d4037", "#455a9c", "#6a7d00", "#ad4e8a", "#37616d"];
export const managerColor = (index: number) => MANAGER_COLORS[index % MANAGER_COLORS.length]!;
