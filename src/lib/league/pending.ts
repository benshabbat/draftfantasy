import { count } from "@/lib/format";
import type { PlayerLive } from "@/lib/types";
import { RULES } from "./rules";

export interface Pending {
  kind: "full" | "cleanSheet" | "defence" | "cleanSheetRisk" | "bonus";
  /** חיובי: אפשר להרוויח. שלילי: אפשר לאבד. */
  points: number;
  text: string;
}

/** מה עוד יכול לקרות לניקוד של שחקן עד סוף המשחק, חוץ משערים ובישולים. */
export function pendingFor(p: PlayerLive): Pending[] {
  if (p.phase !== "live" || p.minutes === 0) return [];
  const out: Pending[] = [];
  const sheet = RULES.cleanSheet[p.type];
  const early = p.minutes < RULES.fullGame;

  if (p.onPitch && early) out.push({ kind: "full", points: 1, text: "אם יגיע לדקה 60" });
  if (p.onPitch && early && sheet > 0 && p.conceded === 0) {
    out.push({ kind: "cleanSheet", points: sheet, text: "על שער נקי, אם ישחק 60 דקות" });
  }
  const need = RULES.defActions[p.type] - p.defActions;
  if (p.onPitch && need > 0 && need <= 5) {
    out.push({ kind: "defence", points: RULES.defPoints, text: `בעוד ${count(need, "פעולת הגנה אחת", "פעולות הגנה")}` });
  }
  // מי שהוחלף אחרי דקה 60 שומר על השער הנקי גם אם הקבוצה תספוג אחר כך
  if (p.onPitch && p.cleanSheet > 0 && sheet > 0) {
    out.push({ kind: "cleanSheetRisk", points: -sheet, text: "אם הקבוצה תספוג" });
  }
  if (p.bonus > 0) out.push({ kind: "bonus", points: -p.bonus, text: "אם יאבד את הבונוס הזמני" });
  return out;
}
