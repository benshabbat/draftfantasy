import { describe, expect, it } from "vitest";
import { readAvailability } from "@/lib/player/availability";
import { diff } from "@/lib/league/changes";
import { compose } from "@/lib/league/compose";
import { demoBundle, demoHistory } from "@/lib/demo/demo";
import { passes } from "@/lib/league/ownership";
import { pointsOf, readHistory, readSchedule, resultOf, storyOf, summarize } from "@/lib/league/season";

describe("הודעות הכשירות של FPL", () => {
  it.each([
    ["Thigh injury - Expected back 2 Jan", "פציעה בירך, צפוי לחזור ב-2.1", "2.1"],
    ["Achilles injury - Unknown return date", "פציעה בגיד אכילס, לא ידוע מתי יחזור", null],
    ["Knock - 75% chance of playing", "חבלה, 75% סיכוי לשחק", null],
    ["Unspecified injury - 75% chance of playing", "פציעה, לא פורסם איזו, 75% סיכוי לשחק", null],
    ["Suspended until 10 Jan", "מושעה, צפוי לחזור ב-10.1", "10.1"],
  ])("%s", (news, text, back) => expect(readAvailability(news)).toMatchObject({ text, back, translated: true }));
  it("מעבר רשמי", () => {
    expect(readAvailability("Has joined Al Hilal permanently").joined).toEqual({ club: "Al Hilal", loan: false });
    expect(readAvailability("Has joined Borussia Dortmund on loan for the rest of the season").joined).toEqual({ club: "Borussia Dortmund", loan: true });
    expect(readAvailability("Has joined AC Milan on a season-long loan until 30 Jun").joined).toEqual({ club: "AC Milan", loan: true });
    expect(readAvailability("Knee injury - 75% chance of playing").joined).toBeNull();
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
    expect(s.minutes).toBe(1433);
    expect(s.per90).toBeCloseTo((79 / 1433) * 90);
  });
  it("ניצחון והפסד לפי הצד שלו, כי התוצאה נכתבת מארחת קודם", () => {
    expect([1, 2, 7, 8, 9].map((gw) => resultOf(games[gw - 1]!))).toEqual(["win", "draw", "loss", "loss", "win"]);
  });
  it("הפירוט מסתכם בדיוק לניקוד הרשמי, בכל אחד מ-18 המשחקים", () => {
    for (const g of games) expect(pointsOf(g, 4).reduce((n, l) => n + l.points, 0)).toBe(g.points);
  });
  it("הסבר על משחק: מה עשה, ומה כמעט קרה", () => {
    expect(storyOf(games[1]!, 4)).toEqual(["פתח בהרכב ושיחק 69 דקות.", "הגיע למצבים טובים (\u2066xG\u00a01.48\u2069) ולא כבש.", "3 פעולות הגנה (2 הרחקות, חסימות וחטיפות, חילוץ כדור)."]);
    expect(storyOf(games[9]!, 4).slice(0, 3)).toEqual(["שיחק את כל המשחק.", "כבש 2 שערים.", "בישל שער."]);
    expect(storyOf(games[17]!, 4)).toEqual(["נכנס מהספסל ושיחק 11 דקות."]);
    expect(storyOf({ ...games[0]!, minutes: 0 }, 4)).toEqual(["לא שיחק."]);
  });
  it("מגן: פעולות הגנה, שער נקי וספיגות נספרים לפי העמדה", () => {
    const g = { ...games[0]!, minutes: 90, goals: 0, bonus: 0, cleanSheet: 0, conceded: 3, defActions: 11, tackles: 3, clearances: 8, recoveries: 5, yellow: 1 };
    expect(pointsOf(g, 2).map((l) => [l.stat, l.points])).toEqual([["minutes", 2], ["defensive_contribution", 2], ["goals_conceded", -1], ["yellow_cards", -1]]);
    expect(storyOf(g, 2)).toContain("11 פעולות הגנה (3 תיקולים, 8 הרחקות, חסימות וחטיפות), ולכן קיבל 2 נקודות.");
    expect(storyOf({ ...g, defActions: 9 }, 2).some((x) => x.endsWith("חסרה לו אחת ל-2 נקודות."))).toBe(true);
  });
  it("לוח המשחקים שנשאר, לפי הסדר", () => {
    const list = readSchedule(demoHistory(249), demoBundle(0).bootstrap);
    expect(list[0]).toMatchObject({ gw: 19, opponent: "LEE", home: false });
    expect(list.map((x) => x.gw)).toEqual([...list.map((x) => x.gw)].sort((a, b) => a - b));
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
