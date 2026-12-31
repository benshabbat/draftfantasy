import type { LiveState, RawOwnership } from "@/lib/types";

/** שלי, של היריב הנוכחי, של מישהו אחר בליגה, או פנוי. קובע את הצבע בכל המסך. */
export type Tone = "mine" | "rival" | "league" | "free";
/** לפי כמה זה נוגע אליי */
export const TONES: Tone[] = ["mine", "rival", "league", "free"];

export const ownerMap = (o: RawOwnership) => new Map(o.element_status.map((x) => [x.element, x.owner]));

export function toneOf(ownerId: number | null | undefined, managers: LiveState["managers"], rivalId?: number | null): Tone {
  if (!ownerId) return "free";
  if (managers[ownerId]?.isMe) return "mine";
  return ownerId === rivalId ? "rival" : "league";
}

export const FILTERS = [
  { id: "all", label: "הכול" }, { id: "mine", label: "שלי" }, { id: "next", label: "היריב הבא" },
  { id: "league", label: "כל היריבים" }, { id: "free", label: "פנויים" }, { id: "watch", label: "במעקב" },
] as const;
export type Filter = (typeof FILTERS)[number]["id"];

export interface FilterContext { managers: LiveState["managers"]; nextRival: number | null; watch: number[] }

/** סינון אחד לעדכונים, למעברים ולכותרות */
export function passes(filter: Filter, p: { id: number; ownerId: number | null }, ctx: FilterContext): boolean {
  switch (filter) {
    case "all": return true;
    case "watch": return ctx.watch.includes(p.id);
    case "next": return p.ownerId !== null && p.ownerId === ctx.nextRival;
    case "league": return toneOf(p.ownerId, ctx.managers) === "league";
    default: return toneOf(p.ownerId, ctx.managers) === filter;
  }
}
