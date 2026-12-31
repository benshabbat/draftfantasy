import { describe, expect, it, vi } from "vitest";
import { compose } from "@/lib/league/compose";
import { demoBundle } from "@/lib/demo/demo";
import { buildRound } from "@/lib/league/round";
import { createLeagueStore } from "@/stores/league-store";

const raw = demoBundle(0);
const round = (gw: number, list = raw.bootstrap.fixtures![gw] ?? []) => buildRound(gw, list, raw.bootstrap, raw.league, 716077);

describe("מחזור עתידי", () => {
  it("המשחקים, המועדים והיריב של אותו מחזור", () => {
    const r = round(19);
    expect(r).toMatchObject({ gw: 19, deadline: "2027-01-01T18:30:00Z", waivers: "2026-12-31T18:30:00Z", opponentEntryId: 716029 });
    expect(r.fixtures).toHaveLength(10);
    expect(r.fixtures.every((f) => f.homeName && f.awayName && f.home !== "?")).toBe(true);
  });
  it("משחק בלי מועד בסוף, ומחזור בלי עימות או משחקים לא נופל", () => {
    const at = (id: number, kickoff_time: string | null) => ({ id, team_h: 1, team_a: 2, kickoff_time });
    expect(round(30, [at(1, null), at(2, "2027-03-20T15:00:00Z"), at(3, "2027-03-19T20:00:00Z")]).fixtures.map((f) => f.id)).toEqual([3, 2, 1]);
    expect(round(30)).toMatchObject({ opponentEntryId: null, deadline: null, fixtures: [] });
  });
  it("אפשר להתקדם עד המחזור האחרון שיש לו משחקים", () => {
    expect(compose(raw, { entryId: 716077, now: "2026-12-30T20:00:00Z" })).toMatchObject({ gw: 18, lastGw: 21 });
  });
  it("כשהטעינה נכשלת נשמר מה שכבר נטען", async () => {
    const store = createLeagueStore(null);
    const reply = vi.fn(async () => Response.json(round(19)));
    vi.stubGlobal("fetch", reply);
    await store.getState().loadRound(19);
    reply.mockImplementation(async () => new Response("", { status: 502 }));
    await store.getState().loadRound(19);
    await store.getState().loadRound(20);
    vi.unstubAllGlobals();
    expect(store.getState().rounds[19]?.fixtures).toHaveLength(10);
    expect(store.getState().rounds[20]).toBeNull();
  });
});
