import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { demoBundle, demoTimelines } from "@/lib/demo/demo";
vi.mock("server-only", () => ({}));

const raw = demoBundle(0);
const NOW = Date.parse("2026-12-29T20:20:00Z");
const board = { events: [{ id: "77", competitions: [{ competitors: [{ homeAway: "home", team: { id: "306" } }, { homeAway: "away", team: { id: "357" } }] }] }] };
const goal = {
  id: "1", type: { type: "goal" }, clock: { value: 4800, displayValue: "80'" }, team: { id: "357" }, wallclock: "2026-12-29T21:09:00Z",
  text: "Goal! Hull City 0, Leeds United 4. Anton Stach (Leeds United) right footed shot from outside the box to the top right corner. Assisted by Sean Longstaff.",
  participants: [{ athlete: { displayName: "Anton Stach" } }, { athlete: { displayName: "Sean Longstaff" } }],
};

describe("טעינה מ-ESPN", () => {
  beforeEach(() => { vi.resetModules(); vi.spyOn(console, "error").mockImplementation(() => {}); });
  afterEach(() => vi.unstubAllGlobals());

  it("מוצא את המשחק לפי היום והקבוצות, ומשחק שלא נמצא פשוט חסר", async () => {
    const f = vi.fn(async (u: string) => Response.json(u.includes("scoreboard") ? board : { keyEvents: [goal] }));
    vi.stubGlobal("fetch", f);
    const { loadMatches } = await import("@/lib/server/espn");
    const [{ timelines: t }] = await Promise.all([loadMatches(raw, NOW), loadMatches(raw, NOW)]);
    expect(Object.keys(t)).toEqual(["176"]);
    expect(t[176]![0]).toMatchObject({ minute: "80", side: "a", who: { id: 335 }, other: { id: 339 }, at: "2026-12-29T21:09:00Z" });
    expect(f.mock.calls.map(([u]) => u.split("eng.1")[1])).toEqual(["/scoreboard?dates=20261229", "/summary?event=77"]);
  });
  it("כש-ESPN לא עונה אין אירועים, ושום דבר לא נופל", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 500 })));
    const { loadMatches } = await import("@/lib/server/espn");
    expect(await loadMatches(raw, NOW)).toEqual({ timelines: {}, lineups: {}, stats: {} });
  });
  it("מחפש הרכבים רק ב-90 הדקות שלפני הבעיטה", async () => {
    const f = vi.fn(async (_: string) => Response.json({ events: [] }));
    vi.stubGlobal("fetch", f);
    const { loadMatches } = await import("@/lib/server/espn");
    const days = async (now: string) => { f.mockClear(); await loadMatches(raw, Date.parse(now)); return f.mock.calls.map(([u]) => u.split("dates=")[1]); };
    expect(await days("2026-12-30T17:59:00Z")).toEqual(["20261229"]);
    expect(await days("2026-12-30T18:00:00Z")).toEqual(["20261230"]);
  });
  it("בהדגמה השערים תמיד מסתדרים עם התוצאה, גם אחרי השער המומצא", () => {
    for (const b of [raw, demoBundle(40_000)]) {
      const t = demoTimelines(b);
      for (const f of b.live.fixtures.filter((x) => x.started)) expect(t[f.id]!.filter((e) => e.score)).toHaveLength(f.team_h_score! + f.team_a_score!);
    }
  });
});
