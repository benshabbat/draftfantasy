import type { Pos } from "@/lib/types";

/** חוקי הניקוד, כפי שמופיעים בהגדרות של FPL Draft. */
export const RULES = {
  fullGame: 60,
  goal: { 1: 10, 2: 6, 3: 5, 4: 4 } as Record<Pos, number>,
  assist: 3,
  cleanSheet: { 1: 4, 2: 4, 3: 1, 4: 0 } as Record<Pos, number>,
  /** כמה פעולות הגנה צריך בשביל 2 נקודות. שוער לא מקבל. */
  defActions: { 1: 0, 2: 10, 3: 12, 4: 12 } as Record<Pos, number>,
  defPoints: 2,
  penSaved: 5, penMissed: -2, ownGoal: -2, yellow: -1, red: -3,
} as const;
