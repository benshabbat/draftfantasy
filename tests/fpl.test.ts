import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { demoBundle } from "@/lib/demo/demo";
vi.mock("server-only", () => ({}));

const b = demoBundle(0);
for (const e of b.bootstrap.elements) e.code = 1000 + e.id;
function reply(url: string): unknown {
  if (url === "https://fantasy.premierleague.com/api/bootstrap-static/") {
    return { elements: [{ code: 1399, penalties_order: null, corners_and_indirect_freekicks_order: 1, direct_freekicks_order: 1 }] };
  }
  const path = url.split("/api")[1]!;
  if (path === "/game") return b.game;
  if (path === "/bootstrap-static") return b.bootstrap;
  if (path === "/league/179546/details") return b.league;
  if (path === "/league/179546/element-status") return b.ownership;
  if (path === "/draft/league/179546/transactions") return { transactions: b.transactions };
  if (path === "/event/18/live") return b.live;
  if (/^\/event\/1[3-7]\/live$/.test(path)) {
    return { elements: { 399: { stats: { minutes: 90, starts: 1 } } }, fixtures: b.live.fixtures.map((x) => ({ ...x, finished: true })) };
  }
  const m = path.match(/^\/entry\/(\d+)\/event\/18$/);
  return m ? b.picks[Number(m[1])] : undefined;
}

describe("טעינה מ-FPL", () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllGlobals());

  it("פונה לכתובות הנכונות, מרכיב מצב, ולא מכפיל בקשות", async () => {
    const f = vi.fn(async (u: string) => {
      const body = reply(u);
      return body ? Response.json(body) : new Response("", { status: 404 });
    });
    vi.stubGlobal("fetch", f);
    const { getLiveState } = await import("@/lib/server/fpl");
    const [a] = await Promise.all([getLiveState(), getLiveState()]);
    expect(a.demo).toBe(false);
    expect(a.duels[0]!.a.score).toBe(11);
    expect(f).toHaveBeenCalledTimes(22); // 7 כלליות + 5 מחזורים קודמים + 10 סגלים
    expect(a.players[399]!.recent!.map((g) => g.gw)).toEqual([13, 14, 15, 16, 17]);
    expect(a.players[399]!.duties.map((d) => d.kind)).toEqual(["corners", "freeKicks"]);
  });

  it("בלי FPL הרגיל הכול עובד, רק בלי הבועטים", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn(async (u: string) => (u.includes("fantasy.") ? new Response("", { status: 503 }) : Response.json(reply(u)))));
    const { getLiveState } = await import("@/lib/server/fpl");
    const s = await getLiveState();
    expect(s.duels[0]!.a.score).toBe(11);
    expect(s.players[399]!.duties).toEqual([]);
  });

  it("מחזור קודם שלא נטען חסר, והשאר ממשיך", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn(async (u: string) => (u.endsWith("/event/15/live") ? new Response("", { status: 503 }) : Response.json(reply(u)))));
    const { getLiveState } = await import("@/lib/server/fpl");
    expect((await getLiveState()).players[399]!.recent!.map((g) => g.gw)).toEqual([13, 14, 16, 17]);
  });

  it("תקלה לא נשמרת במטמון", async () => {
    let down = true;
    vi.stubGlobal("fetch", vi.fn(async (u: string) => (down ? new Response("", { status: 503 }) : Response.json(reply(u)))));
    const { getLiveState } = await import("@/lib/server/fpl");
    await expect(getLiveState()).rejects.toThrow("503");
    down = false;
    expect((await getLiveState()).duels).toHaveLength(5);
  });
});
