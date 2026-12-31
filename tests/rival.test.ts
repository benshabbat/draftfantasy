import { describe, expect, it } from "vitest";
import { demoBundle } from "@/lib/demo/demo";
import { compose } from "@/lib/league/compose";
import { rivalProfile } from "@/lib/league/rival";
import { buildMarket } from "@/lib/market/market";

const ME = 716077;
const raw = demoBundle(0);
const d = compose(raw, { entryId: ME, now: new Date(0).toISOString(), demo: true });
const market = buildMarket(raw, ME);
const rival = d.next!.opponentEntryId!;

describe("הכר את היריב", () => {
  const r = rivalProfile(d, market, rival, ME);
  it("היריב הבא: מקום, פגישות, הרכב ואיומים מהסגל שלו", () => {
    expect(d.table[r.place - 1]!.entryId).toBe(rival);
    expect(r.meetings[0]).toBe(d.next!.gw);
    expect(r.lineup!.xi).toHaveLength(11);
    expect(r.threats).toHaveLength(3);
    expect(r.threats.every((t) => d.players[t.id]!.ownerId === rival)).toBe(true);
    expect(r.threats[0]!.score).toBeGreaterThanOrEqual(r.threats[2]!.score);
  });
  it("שחקנים נפגשים רק כשהקבוצות שלהם משחקות זו מול זו במחזור הבא", () => {
    for (const x of d.table.filter((t) => !t.isMe)) for (const c of rivalProfile(d, market, x.entryId, ME).clashes) {
      for (const id of c.mine) {
        expect(d.players[id]).toMatchObject({ ownerId: ME, team: c.myTeam });
        expect(d.upcoming[d.players[id]!.teamId]!.some((u) => u.gw === d.next!.gw && u.opponent === c.hisTeam)).toBe(true);
      }
      for (const id of c.his) expect(d.players[id]).toMatchObject({ ownerId: x.entryId, team: c.hisTeam });
    }
  });
  it("ספסל: רק מי שלא נספר", () => {
    const side = d.duels.flatMap((x) => [x.a, x.b]).find((s) => s.entryId === rival)!;
    const all = side.slots.reduce((n, s) => n + d.players[s.id]!.points, 0);
    expect(r.score! + r.benched).toBe(all);
  });
  it("חילופים: רק שלו, ובקשה שהפסיד לא נספרת כחילוף", () => {
    const claim = (id: number, entryId: number, result: "done" | "taken") => ({ id, entryId, kind: "waiver" as const, inId: 1, outId: 2, at: `2026-12-2${id}T00:00:00Z`, result, takenBy: null });
    const m = { ...market, rounds: [{ gw: 18, waivers: null, claims: [claim(1, rival, "done"), claim(2, rival, "taken"), claim(3, ME, "done"), claim(4, rival, "done")] }],
      race: [{ entryId: ME, pick: 2, out: [], doubt: [], needs: [] }, { entryId: rival, pick: 5, out: [], doubt: [], needs: [] }] };
    const p = rivalProfile(d, m, rival, ME);
    expect([p.done.map((c) => c.id), p.lost, p.ahead, p.pick]).toEqual([[4, 1], 1, false, 5]);
  });
});
