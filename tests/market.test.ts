import { describe, expect, it } from "vitest";
import { demoBundle } from "@/lib/demo";
import { ARRIVALS, moveFor, MOVES } from "@/lib/january";
import { hasCrest } from "@/lib/crests";
import { buildMarket, replacementFor } from "@/lib/market";
import { dutiesByPlayer } from "@/lib/set-pieces";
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
  it("מושאל שלא יכול לשחק נגד הקבוצה שלו נשאר ברשימה, עם אזהרה", () => {
    const b = structuredClone(raw);
    b.bootstrap.elements.find((e) => e.id === 401)!.status = "n";
    expect(buildMarket(b, 716077).recommended.find((r) => r.id === 401)!.cons).toContain("לא משחק במחזור הבא");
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

describe("כדורים נייחים", () => {
  const duties = dutiesByPlayer(raw);
  const kinds = (id: number) => (duties.get(id) ?? []).filter((d) => d.acting).map((d) => d.kind);
  it("Garner ראשון בקרנות ובחופשיות, ושני בפנדלים", () => {
    expect(duties.get(239)).toEqual([
      { kind: "penalties", order: 2, acting: false }, { kind: "corners", order: 1, acting: true }, { kind: "freeKicks", order: 1, acting: true },
    ]);
  });
  it("כש-Mateta פצוע, Nketiah בועט הפנדלים בפועל", () => {
    expect(kinds(223)).toEqual([]);
    expect(kinds(224)).toEqual(["penalties"]);
  });
  it("רשימת הפנויים: רק פנויים וכשירים, ו-Garner ביניהם", () => {
    const names = market.freeTakers.map(name);
    expect(names).toContain("Garner");
    expect(names).toContain("Clarke");
    expect(names).not.toContain("Xhaka");
    expect(names).not.toContain("Cherki");
  });
  it("20 קבוצות בלוח", () => expect(market.setPieces).toHaveLength(20));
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

describe("עוזבים ועוברים", () => {
  it("מקור תקין, קבוצה מהליגה ושם אחד לכל שחקן", () => {
    const teams = new Set(raw.bootstrap.teams.map((t) => t.short_name));
    for (const m of MOVES) {
      expect(teams.has(m.from)).toBe(true);
      expect(m.source.url).toMatch(/^https:\/\//);
    }
    expect(new Set(MOVES.map((m) => m.name)).size).toBe(MOVES.length);
  });
  it("לכל קבוצה במעברים יש סמל", () => {
    const clubs = [...ARRIVALS, ...MOVES].flatMap((x) => [x.from, x.to ?? []].flat());
    expect(clubs.filter((c) => !hasCrest(c))).toEqual([]);
  });
  it("מקושר לשחקן הנכון ב-FPL", () => {
    expect(market.moves).toMatchObject({ "Malo Gusto": 144, "Eli Junior Kroupi": 78, "Lewis Hall": 449, "Cody Gakpo": 367, "Jean-Philippe Mateta": 223 });
  });
  it("לא מתבלבל בין שחקנים עם אותו שם משפחה", () => {
    expect(moveFor({ name: "Dewsbury-Hall", fullName: "Kiernan Dewsbury-Hall", team: "EVE" })).toBeUndefined();
    expect(moveFor({ name: "D.Fofana", fullName: "David Datro Fofana", team: "CHE" })).toBeUndefined();
  });
  it("אחרי מעבר בתוך הליגה עדיין מזהה, לפי הקבוצה החדשה", () => {
    expect(moveFor({ name: "Carvalho", fullName: "Fábio Carvalho", team: "HUL" })?.from).toBe("BRE");
  });
});
