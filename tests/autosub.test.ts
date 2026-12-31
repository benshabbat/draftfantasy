import { describe, expect, it } from "vitest";
import { benchPlan, effectiveXI, projectSubs, type SubInfo } from "@/lib/league/autosub";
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

describe("סדר העלייה מהספסל", () => {
  const wait = { minutes: 0, points: 0, phase: "pre" as const };
  const plan = (r: ReturnType<typeof squad>) => benchPlan(projectSubs(r.picks, r.info), r.info).map((b) => [b.slot.id, b.order, b.state]);

  it("הראשון מכסה את כולם, והבאים מחכים לחסר נוסף", () => {
    expect(plan(squad([2, 3, 4], { 7: wait, 10: wait, 13: wait, 14: wait, 15: wait }))).toEqual([
      [12, null, { kind: "idle" }],
      [13, 1, { kind: "covers", ids: [7, 10], all: true }],
      [14, 2, { kind: "waits" }],
      [15, 3, { kind: "waits" }],
    ]);
  });
  it("3 מגנים בלבד: במקום מגן נכנס רק מגן, גם אם הוא אחרון בתור", () => {
    // מגן 5 כבר הוחלף בקשר 13, אז נשארו בדיוק 3 מגנים
    expect(plan(squad([3, 3, 2], { 5: out, 2: wait, 7: wait, 14: wait, 15: wait })).slice(1)).toEqual([
      [13, 1, { kind: "in", for: 5, pending: false }],
      [14, 2, { kind: "covers", ids: [7], all: false }],
      [15, 3, { kind: "covers", ids: [2], all: false }],
    ]);
  });
  it("מחליף שלא שיחק מדולג, ושוער רק במקום שוער", () => {
    expect(plan(squad([2, 3, 4], { 1: wait, 7: wait, 13: out }))).toEqual([
      [12, null, { kind: "covers", ids: [1], all: false }],
      [13, 1, { kind: "skipped" }],
      [14, 2, { kind: "covers", ids: [7], all: true }],
      [15, 3, { kind: "waits" }],
    ]);
  });
});
