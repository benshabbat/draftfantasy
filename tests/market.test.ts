import { describe, expect, it } from "vitest";
import { demoBundle } from "@/lib/demo";
import { ARRIVALS } from "@/lib/january";
import { buildMarket, replacementFor } from "@/lib/market";
import { easeLevel, easeOf, teamStrength } from "@/lib/strength";

const raw = demoBundle(0);
const market = buildMarket(raw, 716077);
const name = (id: number | null) => raw.bootstrap.elements.find((e) => e.id === id)?.web_name;
const top = (type: number) => market.recommended.filter((r) => r.type === type).map((r) => name(r.id));

describe("המלצות", () => {
  it("רק פנויים, ומסודרים מהטוב לחלש בכל עמדה", () => {
    const owner = new Map(raw.ownership.element_status.map((o) => [o.element, o.owner]));
    for (const r of market.recommended) expect(owner.get(r.id)).toBeNull();
    for (const t of [2, 3, 4]) {
      const s = market.recommended.filter((r) => r.type === t).map((r) => r.score);
      expect(s).toEqual([...s].sort((a, b) => b - a));
    }
  });
  it("Marmoush ראשון בהתקפה, במקום Nketiah", () => {
    expect(top(4)[0]).toBe("Marmoush");
    expect(name(replacementFor(market.recommended.find((r) => r.id === 401)!, market.mine, [78]))).toBe("Nketiah");
  });
  it("לא מציע להחליף את Kroupi, ובלי ההגנה הוא היה הראשון ברשימה", () => {
    const rec = market.recommended.find((r) => r.type === 3)!;
    expect(name(replacementFor(rec, market.mine, [78]))).not.toBe("Kroupi.Jr");
    expect(name(replacementFor(rec, market.mine, []))).toBe("Kroupi.Jr");
  });
  it("פצוע לא מומלץ", () => {
    const b = structuredClone(raw);
    b.bootstrap.elements.find((e) => e.id === 401)!.status = "i";
    expect(buildMarket(b, 716077).recommended.some((r) => r.id === 401)).toBe(false);
  });
  it("מי שנוסף אחרי פתיחת החלון מופיע כמצטרף חדש", () => {
    const b = structuredClone(raw);
    b.bootstrap.elements[0]!.added = "2027-01-04T10:00:00Z";
    b.bootstrap.elements[1]!.added = "2026-12-27T10:00:00Z";
    expect(buildMarket(b, 716077).newcomers).toEqual([b.bootstrap.elements[0]!.id]);
  });
});

describe("קושי משחקים", () => {
  it("בית מול התקפה חלשה נוח להגנה, חוץ מול חזקה קשה", () => {
    const s = teamStrength(raw.bootstrap);
    expect(easeLevel(easeOf(s, 20, true).easeDef)).toBe("easy");
    expect(easeLevel(easeOf(s, 15, false).easeDef)).toBe("hard");
  });
});

it("לכל הגעה יש מקור תקין וקבוצה מהליגה", () => {
  const teams = new Set(raw.bootstrap.teams.map((t) => t.short_name));
  for (const a of ARRIVALS) {
    expect(teams.has(a.to)).toBe(true);
    expect(a.source.url).toMatch(/^https:\/\//);
  }
});
