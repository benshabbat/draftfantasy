export interface Kit { base: string; sleeve: string; stripe?: string }

/** צבעים כלליים לכל קבוצה, רק כדי לזהות אותה במבט. לא חולצות רשמיות. */
const KITS: Record<string, Kit> = {
  ARS: { base: "#dc2433", sleeve: "#f5f5f5" }, AVL: { base: "#7b2142", sleeve: "#a3d1ee" }, BOU: { base: "#d0222d", sleeve: "#1b1b20", stripe: "#1b1b20" },
  BRE: { base: "#f5f5f5", sleeve: "#d9232e", stripe: "#d9232e" }, BHA: { base: "#f5f5f5", sleeve: "#1c62c9", stripe: "#1c62c9" },
  CHE: { base: "#1f49bd", sleeve: "#1f49bd" }, COV: { base: "#83c5ee", sleeve: "#83c5ee" }, CRY: { base: "#1f55b5", sleeve: "#cc2a40", stripe: "#cc2a40" },
  EVE: { base: "#2253b8", sleeve: "#f5f5f5" }, FUL: { base: "#f5f5f5", sleeve: "#25272d" }, HUL: { base: "#f0a02c", sleeve: "#202024", stripe: "#202024" },
  IPS: { base: "#2b63cc", sleeve: "#f5f5f5" }, LEE: { base: "#f5f5f5", sleeve: "#f2cf45" }, LIV: { base: "#c01f31", sleeve: "#c01f31" },
  MCI: { base: "#86c1ea", sleeve: "#f5f5f5" }, MUN: { base: "#d42a32", sleeve: "#202024" }, NEW: { base: "#f5f5f5", sleeve: "#202024", stripe: "#202024" },
  NFO: { base: "#d2242f", sleeve: "#d2242f" }, TOT: { base: "#f5f5f5", sleeve: "#1a2550" }, SUN: { base: "#f5f5f5", sleeve: "#202024", stripe: "#d9232e" },
};
const KEEPER: Kit = { base: "#a896ee", sleeve: "#6f5cc0" };

export const kitOf = (team: string, type: number): Kit => (type === 1 ? KEEPER : KITS[team] ?? { base: "#9fbcbd", sleeve: "#6c8c8e" });
