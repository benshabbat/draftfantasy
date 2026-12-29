import { describe, expect, it } from "vitest";
import { effectiveXI, projectSubs, type SubInfo } from "@/lib/autosub";
import type { Phase, Pos } from "@/lib/types";

/** 4-4-2: שוער 1, מגנים 2-5, קשרים 6-9, חלוצים 10-11. ספסל: שוער 12 ואז לפי הפרמטר. */
function squad(bench: [Pos, Pos, Pos], over: Record<number, Partial<SubInfo>> = {}) {
  const types: Pos[] = [1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 1, ...bench];
  const info = (id: number): SubInfo => ({ type: types[id - 1]!, minutes: 90, phase: "done" as Phase, points: 2, ...over[id] });
  const picks = types.map((_, i) => ({ element: i + 1, position: i + 1 }));
  return { picks: { picks }, info };
}
const out = { minutes: 0, points: 0 };
const xi = (r: ReturnType<typeof squad>) => effectiveXI(projectSubs(r.picks, r.info)).map((s) => s.id).sort((a, b) => a - b);

describe("חילופים אוטומטיים", () => {
  it("בלי חסרים אין חילופים", () => {
    expect(xi(squad([2, 3, 4]))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });
  it("הראשון בספסל נכנס במקום קשר שלא שיחק", () => {
    expect(xi(squad([2, 3, 4], { 7: out }))).toEqual([1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 13]);
  });
  it("דקה אחת מספיקה כדי לבטל את החילוף", () => {
    expect(xi(squad([2, 3, 4], { 7: { minutes: 1, points: 1 } }))).toContain(7);
  });
  it("לא מחליפים שחקן שהמשחק שלו עוד לא נגמר", () => {
    expect(xi(squad([2, 3, 4], { 7: { ...out, phase: "live" } }))).toContain(7);
    expect(xi(squad([2, 3, 4], { 7: { ...out, phase: "pre" } }))).toContain(7);
  });
  it("שוער מוחלף רק בשוער", () => {
    const r = xi(squad([2, 3, 4], { 1: out }));
    expect(r).toContain(12);
    expect(r).not.toContain(13);
  });
  it("מדלגים על מי שישבור את המערך: נשארים לפחות שלושה מגנים", () => {
    // שני מגנים חסרים. הקשר הראשון נכנס (נשארו 3), ובשביל השני חייבים מגן.
    expect(xi(squad([3, 3, 2], { 2: out, 3: out }))).toEqual([1, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15]);
  });
  it("חלוץ יחיד לא מוחלף בקשר", () => {
    expect(xi(squad([3, 3, 4], { 10: out, 11: out }))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 13, 15]);
  });
  it("מחליף שלא שיחק מדולג, ומחליף שעוד לא התחיל מסומן כלא ודאי", () => {
    const a = projectSubs(...Object.values(squad([2, 3, 4], { 7: out, 13: out })) as [never, never]);
    expect(a.find((s) => s.sub === "in")?.id).toBe(14);
    const b = projectSubs(...Object.values(squad([2, 3, 4], { 7: out, 13: { ...out, phase: "pre" } })) as [never, never]);
    expect(b.find((s) => s.sub === "in")).toMatchObject({ id: 13, pending: true });
  });
});
