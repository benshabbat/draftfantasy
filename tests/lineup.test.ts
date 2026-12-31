import { describe, expect, it } from "vitest";
import { demoBundle } from "@/lib/demo/demo";
import { bestLineup, edge, total } from "@/lib/league/lineup";
import { buildMarket } from "@/lib/market/market";
import type { Pos, Rated } from "@/lib/types";

const squad = (scores: Record<Pos, number[]>): Rated[] => {
  let id = 0;
  return ([1, 2, 3, 4] as Pos[]).flatMap((type) => scores[type].map((score) => ({ id: ++id, type, score })));
};
const shape = (xi: Rated[]) => [2, 3, 4].map((t) => xi.filter((p) => p.type === t).length).join("-");

describe("ההרכב הטוב ביותר", () => {
  it("בוחר מערך לפי הציונים, ולא פחות מ-3 מגנים, 2 קשרים וחלוץ", () => {
    expect(shape(bestLineup(squad({ 1: [3, 1], 2: [1, 1, 1, 1, 1], 3: [5, 5, 5, 5, 2], 4: [6, 6, 6] }))!.xi)).toBe("3-4-3");
    expect(shape(bestLineup(squad({ 1: [3, 1], 2: [6, 6, 6, 6, 6], 3: [5, 5, 5, 5, 1], 4: [2, 0, 0] }))!.xi)).toBe("5-4-1");
  });
  it("הספסל לפי הציון, והשוער בנפרד", () => {
    const l = bestLineup(squad({ 1: [3, 4], 2: [5, 5, 5, 1, 2], 3: [5, 5, 5, 5, 3], 4: [6, 6, 6] }))!;
    expect(l.xi[0]).toMatchObject({ type: 1, score: 4 });
    expect(l.bench.map((p) => p.score)).toEqual([3, 2, 1]);
    expect(l.keeper).toMatchObject({ score: 3 });
  });
  it("מי עדיף על הנייר", () => expect([edge(60, 40), edge(47.6, 52.4), edge(40, 60)]).toEqual(["אתה עדיף", "זה צמוד", "היריב עדיף"]));
  it("אין הרכב כשחסרים שחקנים", () => expect(bestLineup(squad({ 1: [1], 2: [1, 1], 3: [1, 1, 1, 1, 1], 4: [1, 1, 1] }))).toBeNull());

  it("בסגל האמיתי: 11 שחקנים שלי, ופצוע לא פותח", () => {
    const raw = demoBundle(0);
    const mine = buildMarket(raw, 716077).squads[716077]!;
    const l = bestLineup(mine)!;
    expect(mine).toHaveLength(15);
    expect(l.xi).toHaveLength(11);
    raw.bootstrap.elements.find((e) => e.id === l.xi.at(-1)!.id)!.status = "i";
    const after = bestLineup(buildMarket(raw, 716077).squads[716077]!)!;
    expect(after.xi.map((p) => p.id)).not.toContain(l.xi.at(-1)!.id);
    expect(total(after.xi)).toBeLessThan(total(l.xi));
  });
});
