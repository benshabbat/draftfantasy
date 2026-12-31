import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { METRICS, ranked, recapRows, squadOf, standouts, type RecapRow } from "@/lib/match/recap";
import type { RawElement, RawLive } from "@/lib/types";
vi.mock("server-only", () => ({}));

const row = (id: number, x: Partial<RecapRow> = {}): RecapRow => ({ id, points: 0, goals: 0, assists: 0, cleanSheet: 0, xg: 0, xa: 0, defActions: 0, tackles: 0, saves: 0, conceded: 0, shots: 0, onTarget: 0, created: 0, ...x });
const metric = (id: string) => METRICS.find((m) => m.id === id)!;

describe("מצטייני המחזור", () => {
  it("רק מי ששיחק, עם הבעיטות שלו", () => {
    const live = { elements: { 1: { stats: { minutes: 90, total_points: 9, expected_goals: "0.71" } }, 2: { stats: { minutes: 0 } } }, fixtures: [] } as RawLive;
    expect(recapRows(live, { 1: { shots: 4, onTarget: 2, created: 3 } })).toEqual([row(1, { points: 9, xg: 0.71, shots: 4, onTarget: 2, created: 3 })]);
  });
  it("הסדר לפי המדד, אחר כך שובר השוויון, ובלי אפסים", () => {
    const rows = [row(1, { shots: 3, onTarget: 1 }), row(2, { shots: 3, onTarget: 3 }), row(3), row(4, { shots: 6 })];
    expect(ranked(rows, metric("shots")).map((r) => r.id)).toEqual([4, 2, 1]);
  });
  it("בהצלות, מי שספג פחות קודם", () => {
    expect(ranked([row(1, { saves: 5, conceded: 3 }), row(2, { saves: 5 })], metric("saves")).map((r) => r.id)).toEqual([2, 1]);
  });
  it("בולט הוא מי שבין הראשונים בשני מדדים לפחות", () => {
    expect(standouts([row(3, { points: 8 }), row(2, { points: 10, shots: 2 }), row(1, { points: 16, shots: 5, xg: 1 })])).toMatchObject([{ row: { id: 1 }, in: ["נקודות", "בעיטות", "מצבי הבקעה"] }, { row: { id: 2 }, in: ["נקודות", "בעיטות"] }]);
  });
  it("מי שעבר קבוצה מאז עדיין שייך למשחק ששיחק בו", () => {
    const live = { elements: { 1: { stats: {}, explain: [[[], 50]] }, 2: { stats: {}, explain: [[[], 60]] } }, fixtures: [] } as RawLive;
    const elements = [{ id: 1, team: 9 }, { id: 2, team: 9 }, { id: 3, team: 5 }, { id: 4, team: 6 }] as RawElement[];
    expect(squadOf(live, elements, { id: 50, team_h: 5, team_a: 6 }, "h").map((e) => e.id)).toEqual([1, 3]);
  });
});

describe("בעיטות מ-ESPN", () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllGlobals());
  const live = { elements: {}, fixtures: [{ id: 1, started: true, finished: true, finished_provisional: true, kickoff_time: "2026-12-29T19:30:00Z", team_h: 1, team_a: 2 }] } as unknown as RawLive;
  const boot = {
    teams: [{ id: 1, name: "Arsenal", short_name: "ARS", code: 3 }, { id: 2, name: "Chelsea", short_name: "CHE", code: 8 }],
    elements: [{ id: 7, team: 1, web_name: "Saka", first_name: "Bukayo", second_name: "Saka" }, { id: 8, team: 1, web_name: "Rice", first_name: "Declan", second_name: "Rice" }] as RawElement[],
  };
  it("בעיטות מההרכב, ומסירות לפני בעיטה מהתיאורים", async () => {
    const say = (text: string, ...who: string[]) => ({ text, play: { participants: who.map((displayName) => ({ athlete: { displayName } })) } });
    vi.stubGlobal("fetch", async (u: string) => Response.json(u.includes("scoreboard")
      ? { events: [{ id: "9", competitions: [{ competitors: [{ homeAway: "home", team: { id: "359" } }, { homeAway: "away", team: { id: "363" } }] }] }] }
      : {
        rosters: [{ team: { id: "359" }, roster: [
          { athlete: { displayName: "Bukayo Saka" }, stats: [{ name: "totalShots", value: 4 }, { name: "shotsOnTarget", value: 2 }] },
          { athlete: { displayName: "Declan Rice" }, stats: [] },
        ] }],
        commentary: [
          say("Attempt missed. Bukayo Saka (Arsenal) shot. Assisted by Declan Rice.", "Bukayo Saka", "Declan Rice"),
          say("Goal! Arsenal 1, Chelsea 0. Bukayo Saka (Arsenal) shot. Assisted by Declan Rice.", "Bukayo Saka", "Declan Rice"),
          say("Foul by Bukayo Saka (Arsenal).", "Bukayo Saka", "Declan Rice"),
        ],
      }));
    const { loadShots } = await import("@/lib/server/espn");
    expect(await loadShots(live, boot)).toEqual({ missing: 0, shots: { 7: { shots: 4, onTarget: 2, created: 0 }, 8: { shots: 0, onTarget: 0, created: 2 } } });
  });
  it("כש-ESPN לא עונה, המשחק נספר כחסר", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", async () => new Response("", { status: 500 }));
    const { loadShots } = await import("@/lib/server/espn");
    expect(await loadShots(live, boot)).toEqual({ missing: 1, shots: {} });
  });
});
