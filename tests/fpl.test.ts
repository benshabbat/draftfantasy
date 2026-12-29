import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { demoBundle } from "@/lib/demo";
vi.mock("server-only", () => ({}));

const b = demoBundle(0);
function reply(url: string): unknown {
  const path = url.split("/api")[1]!;
  if (path === "/game") return b.game;
  if (path === "/bootstrap-static") return b.bootstrap;
  if (path === "/league/179546/details") return b.league;
  if (path === "/league/179546/element-status") return b.ownership;
  if (path === "/draft/league/179546/transactions") return { transactions: b.transactions };
  if (path === "/event/18/live") return b.live;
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
    const { getLiveState } = await import("@/lib/fpl");
    const [a] = await Promise.all([getLiveState(), getLiveState()]);
    expect(a.demo).toBe(false);
    expect(a.duels[0]!.a.score).toBe(11);
    expect(f).toHaveBeenCalledTimes(16); // 6 כלליות + 10 סגלים
  });

  it("תקלה לא נשמרת במטמון", async () => {
    let down = true;
    vi.stubGlobal("fetch", vi.fn(async (u: string) => (down ? new Response("", { status: 503 }) : Response.json(reply(u)))));
    const { getLiveState } = await import("@/lib/fpl");
    await expect(getLiveState()).rejects.toThrow("503");
    down = false;
    expect((await getLiveState()).duels).toHaveLength(5);
  });
});
