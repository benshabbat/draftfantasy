import { describe, expect, it } from "vitest";
import { byRelevance } from "@/lib/league/fixtures";
import type { Fixture } from "@/lib/types";

describe("סדר המשחקים", () => {
  it("לייב קודם, אחר כך מה שעוד לא התחיל, ובסוף מה שהסתיים", () => {
    const list = [[1, "done"], [2, "pre"], [3, "live"], [4, "done"], [5, "live"]].map(([id, phase]) => ({ id, phase }) as Fixture);
    expect(byRelevance(list).map((f) => f.id)).toEqual([3, 5, 2, 1, 4]);
    expect(list[0]!.id).toBe(1);
  });
});
