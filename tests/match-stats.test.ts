import { describe, expect, it } from "vitest";
import { demoBundle, demoStats } from "@/lib/demo";
import { expectedGoals, readStats } from "@/lib/match-stats";

const f = { team_h: 1, team_a: 2 };
const espnId = (t: number) => t * 10;
const team = (id: string, stats: Record<string, string>) => ({ team: { id }, statistics: Object.entries(stats).map(([name, displayValue]) => ({ name, displayValue })) });
const home = { possessionPct: "48.5", totalShots: "7", shotsOnTarget: "6", wonCorners: "5", redCards: "0", accuratePasses: "90", totalPasses: "123" };
const away = { possessionPct: "51.5", totalShots: "6", shotsOnTarget: "3", wonCorners: "3", redCards: "0", accuratePasses: "98", totalPasses: "128" };

describe("נתוני המשחק", () => {
  it("הבית הוא h גם כש-ESPN מחזיר את החוץ ראשון, וההחזקה מסתכמת ל-100", () => {
    const s = readStats([team("20", away), team("10", home)], f, espnId, { h: 1.484, a: 0.37 });
    expect(s).toEqual([
      { name: "החזקת כדור", h: 49, a: 51, unit: "%" }, { name: "בעיטות", h: 7, a: 6 }, { name: "בעיטות למסגרת", h: 6, a: 3 },
      { name: "שערים צפויים (xG)", h: 1.48, a: 0.37 }, { name: "קרנות", h: 5, a: 3 }, { name: "דיוק במסירות", h: 73, a: 77, unit: "%" },
    ]);
  });
  it("בלי נתונים לשתי הקבוצות, או כשהכול אפס, אין מה להציג", () => {
    expect(readStats([team("10", home)], f, espnId, { h: 1, a: 1 })).toEqual([]);
    expect(readStats([team("10", { totalShots: "0" }), team("20", { totalShots: "0" })], f, espnId)).toEqual([]);
  });
  it("אדומים מוצגים רק כשהיו", () => {
    expect(readStats([team("10", { redCards: "1" }), team("20", { redCards: "0" })], f, espnId)).toEqual([{ name: "כרטיסים אדומים", h: 1, a: 0 }]);
  });
  it("ה-xG של קבוצה הוא סכום השחקנים שלה", () => {
    const raw = demoBundle(0);
    const [x, y] = raw.bootstrap.elements.filter((e) => e.team === 11);
    raw.live.elements[x!.id] = { stats: { expected_goals: "0.40" } };
    raw.live.elements[y!.id] = { stats: { expected_goals: "0.25" } };
    expect(expectedGoals(raw, 11)).toBeCloseTo(0.65);
  });
  it("בהדגמה יש נתונים לכל משחק שהתחיל", () => {
    const raw = demoBundle(0);
    expect(Object.keys(demoStats(raw))).toEqual(raw.live.fixtures.filter((x) => x.started).map((x) => String(x.id)).sort());
  });
});
