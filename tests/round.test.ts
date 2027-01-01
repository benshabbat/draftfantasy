import { describe, expect, it, vi } from "vitest";
import { compose } from "@/lib/league/compose";
import { demoBundle } from "@/lib/demo/demo";
import { betweenRounds, buildRound, nextStop, nextWaiver, takeNow, waiverRan } from "@/lib/league/round";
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
  it("לפני ה-waiver מבקשים, ממנו ועד הנעילה לוקחים מיד, ואחרי הנעילה שוב מבקשים", () => {
    const at = (now: string) => [waiverRan(round(19), now), takeNow(round(19), now)];
    expect(at("2026-12-31T18:29:59Z")).toEqual([false, false]);
    expect(at("2026-12-31T18:30:00.000Z")).toEqual([true, true]);
    expect(at("2027-01-01T18:29:59.999Z")).toEqual([true, true]);
    expect(at("2027-01-01T18:30:00Z")).toEqual([true, false]);
    expect([waiverRan(round(30), "2027-01-01T18:30:00Z"), takeNow(round(30), "2027-01-01T18:30:00Z")]).toEqual([false, false]);
  });
  it("ה-waiver הבא הוא תמיד אחד שעוד לא רץ, גם כשהסבב של המחזור הבא כבר היה", () => {
    const b = structuredClone(raw);
    b.bootstrap.events.data.push({ id: 20, deadline_time: "2027-01-05T18:00:00Z", waivers_time: "2027-01-04T18:00:00Z", finished: false });
    const at = (now: string) => compose(b, { entryId: 716077, now }).waiver;
    expect(at("2026-12-30T20:00:00Z")).toEqual({ gw: 19, at: "2026-12-31T18:30:00Z" });
    expect(at("2027-01-01T10:00:00Z")).toEqual({ gw: 20, at: "2027-01-04T18:00:00Z" });
    expect(nextWaiver(b.bootstrap, "2027-01-04T18:00:00Z")).toBeNull();
  });
  it("המועד הקרוב: ה-waiver, אחריו הנעילה, ואחריה המשחק הראשון של אותו מחזור", () => {
    const d = compose(raw, { entryId: 716077, now: "2026-12-30T20:00:00Z" });
    expect(nextStop(d, "2026-12-31T18:29:59Z")).toEqual({ kind: "waiver", at: "2026-12-31T18:30:00Z" });
    expect(nextStop(d, "2026-12-31T18:30:00Z")).toEqual({ kind: "lock", at: "2027-01-01T18:30:00Z" });
    expect(nextStop(d, "2027-01-01T18:30:00Z")).toEqual({ kind: "kickoff", at: "2027-01-01T20:00:00Z" });
    expect(nextStop(d, "2027-01-01T20:00:00Z")).toBeNull();
    // בלי מועד ל-waiver עוברים ישר לנעילה, ובלי מחזור הבא אין למה לחכות
    expect(nextStop({ ...d, next: { ...d.next!, waivers: null } }, "2026-12-30T20:00:00Z")?.kind).toBe("lock");
    expect(nextStop({ ...d, next: null }, "2026-12-30T20:00:00Z")).toBeNull();
    // משחק של מחזור אחר, גם אם הוא מוקדם יותר, לא נחשב
    const [team, list] = Object.entries(d.upcoming)[0]!;
    const moved = { ...d.upcoming, [team]: [{ ...list[0]!, gw: 20, kickoff: "2027-01-01T19:00:00Z" }, ...list] };
    expect(nextStop({ ...d, upcoming: moved }, "2027-01-01T18:30:00Z")?.at).toBe("2027-01-01T20:00:00Z");
  });
  it("בין מחזורים: רק כשכל המשחקים נגמרו, FPL סגר, ויש מחזור הבא", () => {
    const d = compose(raw, { entryId: 716077, now: "2026-12-30T20:00:00Z" });
    const over = { ...d, fixtures: d.fixtures.map((f) => ({ ...f, phase: "done" as const })) };
    const closed = { ...over, duels: d.duels.map((x) => ({ ...x, finished: true })) };
    expect(betweenRounds(closed)).toBe(d.next);
    expect([d, over, { ...closed, fixtures: d.fixtures }, { ...closed, next: null }, null].map(betweenRounds)).toEqual([null, null, null, null, null]);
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
