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

/** קבוצות מחוץ לליגה שמופיעות במעברים, באותו סגנון: צבעים ודוגמה, לא הסמל הרשמי */
const ABROAD: Record<string, Crest> = {
  "Saint-Étienne": { a: "#0f8a4b", b: "#f7f7f7", pattern: "band" }, Espanyol: { a: "#2a6fc4", b: "#f7f7f7", pattern: "stripes" },
  Monaco: { a: "#d8262f", b: "#f7f7f7", pattern: "sash" }, Frankfurt: { a: "#202024", b: "#d8262f", pattern: "half" },
  Ajax: { a: "#f7f7f7", b: "#d2242f", pattern: "band" }, Inter: { a: "#1c5fb8", b: "#17171b", pattern: "stripes" },
  Juventus: { a: "#f7f7f7", b: "#17171b", pattern: "stripes" }, "Real Madrid": { a: "#f7f7f7", b: "#d9ad3c", pattern: "sash" },
  Milan: { a: "#c8202c", b: "#17171b", pattern: "stripes" }, "RB Leipzig": { a: "#f7f7f7", b: "#d8213f", pattern: "chevron" },
  Leverkusen: { a: "#d9232e", b: "#17171b", pattern: "quarters" }, "Al-Ahli": { a: "#0c7a4d", b: "#f7f7f7", pattern: "half" },
  "Al-Nassr": { a: "#f3cf2c", b: "#1d4d9e", pattern: "peak" }, Trabzonspor: { a: "#7d1f3a", b: "#5cb3e4", pattern: "stripes" },
  Freiburg: { a: "#17171b", b: "#d2242f", pattern: "half" }, Stuttgart: { a: "#f7f7f7", b: "#d2242f", pattern: "band" }, Bayern: { a: "#c8202c", b: "#1c5fb8", pattern: "quarters" },
  Barcelona: { a: "#1d4d9e", b: "#a3213f", pattern: "stripes" }, "Dinamo Zagreb": { a: "#1c5fb8", b: "#f7f7f7", pattern: "sash" }, Galatasaray: { a: "#a3213f", b: "#f0b63a", pattern: "half" },
  "Fenerbahçe": { a: "#1b2a5c", b: "#f3cf2c", pattern: "stripes" },
  Sporting: { a: "#0f7a4a", b: "#f7f7f7", pattern: "hoops" }, PSG: { a: "#1b2a5c", b: "#d2242f", pattern: "band" },
  Roma: { a: "#8e1f2f", b: "#f0b63a", pattern: "band" }, Augsburg: { a: "#f7f7f7", b: "#b3222f", pattern: "hoops" },
  "Atlético Madrid": { a: "#d2242f", b: "#f7f7f7", pattern: "stripes" },
  Feyenoord: { a: "#d2242f", b: "#f7f7f7", pattern: "half" }, Porto: { a: "#1c5fb8", b: "#f7f7f7", pattern: "stripes" },
  Monza: { a: "#d2242f", b: "#f7f7f7", pattern: "sash" }, Valencia: { a: "#f7f7f7", b: "#17171b", pattern: "band" },
  Atalanta: { a: "#1c5fb8", b: "#17171b", pattern: "half" }, Como: { a: "#1f4f8f", b: "#f7f7f7", pattern: "chevron" },
  Benfica: { a: "#d2242f", b: "#f7f7f7", pattern: "chevron" }, Middlesbrough: { a: "#d2242f", b: "#f7f7f7", pattern: "band" },
  Southampton: { a: "#d2242f", b: "#f7f7f7", pattern: "stripes" }, "Al-Hilal": { a: "#1c49c9", b: "#f7f7f7", pattern: "peak" },
  Monterrey: { a: "#1b2a5c", b: "#f7f7f7", pattern: "stripes" }, "Beşiktaş": { a: "#17171b", b: "#f7f7f7", pattern: "half" },
  "Shamrock Rovers": { a: "#0f7a4a", b: "#f7f7f7", pattern: "hoops" },
};

export const hasCrest = (team: string) => team in CRESTS || team in ABROAD;

export const crestOf = (team: string): Crest => CRESTS[team] ?? ABROAD[team] ?? { a: "#8ba3b8", b: "#f7f7f7", pattern: "plain" };

/** מזהי ESPN לפי השמות במעברים וקיצורי FPL. לקבוצות הליגה זהו גיבוי לסמל של FPL. */
const ESPN_IDS: Record<string, number> = {
  "Saint-Étienne": 178, Espanyol: 88, Monaco: 174, Frankfurt: 125, Ajax: 139,
  Inter: 110, Juventus: 111, "Real Madrid": 86, Milan: 103, "RB Leipzig": 11420,
  Leverkusen: 131, "Al-Ahli": 8346, "Al-Nassr": 817, Trabzonspor: 997, "Atlético Madrid": 1068, Roma: 104, Augsburg: 3841, Sporting: 2250, PSG: 160,
  Freiburg: 126, Stuttgart: 134, Bayern: 132, Barcelona: 83, "Dinamo Zagreb": 597, Galatasaray: 432, "Fenerbahçe": 436, Feyenoord: 142, Porto: 437, Monza: 4007,
  Valencia: 94, Atalanta: 105, Como: 2572, Benfica: 1929, Middlesbrough: 369, Southampton: 376, "Al-Hilal": 929, Monterrey: 220, "Beşiktaş": 1895, "Shamrock Rovers": 2564,
  ARS: 359, AVL: 362, BOU: 349, BRE: 337, BHA: 331, CHE: 363, COV: 388, CRY: 384, EVE: 368, FUL: 370,
  HUL: 306, IPS: 373, LEE: 357, LIV: 364, MCI: 382, MUN: 360, NEW: 361, NFO: 393, SUN: 366, TOT: 367,
};

export const espnTeam = (team: string): number | undefined => ESPN_IDS[team];

export function espnBadge(team: string): string | undefined {
  const id = ESPN_IDS[team];
  if (!Number.isSafeInteger(id)) return undefined;
  return `https://a.espncdn.com/combiner/i?img=/i/teamlogos/soccer/500/${id}.png&w=80&h=80`;
}

/** צבע קבוע לכל מנג'ר בליגה, לפי המקום שלו ברשימה. בלי הכחול והכתום של העימות. */
const MANAGER_COLORS = ["#08794a", "#8a35c9", "#a87400", "#c2185b", "#00838f", "#5d4037", "#455a9c", "#6a7d00", "#ad4e8a", "#37616d"];
export const managerColor = (index: number) => MANAGER_COLORS[index % MANAGER_COLORS.length]!;
