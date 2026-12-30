import { describe, expect, it } from "vitest";
import { readAvailability } from "@/lib/availability";
import { diff } from "@/lib/changes";
import { compose } from "@/lib/compose";
import { demoBundle, demoHistory } from "@/lib/demo";
import { passes } from "@/lib/ownership";
import { readHistory, summarize } from "@/lib/season";

describe("הודעות הכשירות של FPL", () => {
  it.each([
    ["Thigh injury - Expected back 2 Jan", "פציעה בירך, צפוי לחזור ב-2.1", "2.1"],
    ["Achilles injury - Unknown return date", "פציעה בגיד אכילס, לא ידוע מתי יחזור", null],
    ["Knock - 75% chance of playing", "חבלה, 75% סיכוי לשחק", null],
    ["Suspended until 10 Jan", "מושעה, צפוי לחזור ב-10.1", "10.1"],
  ])("%s", (news, text, back) => expect(readAvailability(news)).toMatchObject({ text, back, translated: true }));
  it("מעבר רשמי", () => {
    expect(readAvailability("Has joined Al Hilal permanently").joined).toEqual({ club: "Al Hilal", loan: false });
    expect(readAvailability("Has joined Borussia Dortmund on loan for the rest of the season").joined).toEqual({ club: "Borussia Dortmund", loan: true });
  });
  it("מה שלא מובן נשאר כמו שהוא", () => expect(readAvailability("Personal reasons")).toMatchObject({ text: "Personal reasons", translated: false }));
});

describe("העונה של שחקן", () => {
  const games = readHistory(demoHistory(249));
  it("הסכום זהה לסך הנקודות ב-FPL", () => {
    expect(games).toHaveLength(18);
    expect(games.reduce((n, g) => n + g.points, 0)).toBe(79);
    expect(games[1]).toMatchObject({ opponent: "BOU", home: false, score: "1-1" });
  });
  it("ממוצעים ושערים", () => {
    const s = summarize(games, 4);
    expect(s).toMatchObject({ played: 18, starts: 17, goals: 7, assists: 2, defHits: 0 });
    expect(s.last5).toBeCloseTo(3);
  });
});

describe("שינויים בסגלים", () => {
  const snap = (edit?: (b: ReturnType<typeof demoBundle>) => void) => {
    const b = demoBundle(0);
    edit?.(b);
    return compose(b, { entryId: 716077, now: "2026-12-30T10:00:00Z" });
  };
  it("פציעה אצל היריב, ושחקן פנוי שנלקח", () => {
    const next = snap((b) => {
      Object.assign(b.bootstrap.elements.find((e) => e.id === 453)!, { status: "i", news: "Knee injury - Unknown return date" });
      b.ownership.element_status.find((o) => o.element === 401)!.owner = 716029;
    });
    expect(diff(snap(), next).map((c) => [c.name, c.label, c.tone, c.points])).toEqual([["Barnes", "פצוע", "rival", null], ["Marmoush", "הצטרף לסגל", "league", null]]);
  });
});

it("סינון אחד לכל הרשימות", () => {
  const ctx = { managers: { 1: { manager: "a", team: "", isMe: true }, 2: { manager: "b", team: "", isMe: false } }, nextRival: 2, watch: [9] };
  expect(passes("mine", { id: 5, ownerId: 1 }, ctx)).toBe(true);
  expect(passes("league", { id: 5, ownerId: 1 }, ctx)).toBe(false);
  expect(passes("next", { id: 5, ownerId: 2 }, ctx)).toBe(true);
  expect(passes("free", { id: 5, ownerId: null }, ctx)).toBe(true);
  expect(passes("next", { id: 5, ownerId: null }, ctx)).toBe(false);
  expect(passes("watch", { id: 9, ownerId: 2 }, ctx)).toBe(true);
});
