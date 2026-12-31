import { describe, expect, it } from "vitest";
import { compose } from "@/lib/league/compose";
import { demoBundle } from "@/lib/demo/demo";

const state = (elapsed = 0) => compose(demoBundle(elapsed), { entryId: 716077, now: "2026-12-29T20:36:00Z", demo: true });

describe("מצב הליגה מהצילום האמיתי", () => {
  it("התוצאה זהה למה שהמשחק הראה באותו רגע", () => {
    const d = state().duels[0]!;
    expect(d.a).toMatchObject({ manager: "David Chen", isMe: true, score: 11 });
    expect(d.b).toMatchObject({ manager: "Noam", score: 2 });
  });
  it("כל עשר הקבוצות, חמישה עימותים, 15 שחקנים לכל אחת", () => {
    const s = state();
    expect(s.duels).toHaveLength(5);
    const sides = s.duels.flatMap((d) => [d.a, d.b]);
    expect(new Set(sides.map((x) => x.entryId)).size).toBe(10);
    for (const x of sides) {
      expect(x.slots).toHaveLength(15);
      for (const slot of x.slots) expect(s.players[slot.id]?.ownerId).toBe(x.entryId);
    }
  });
  it("משחקים חיים, דקה וכובשים", () => {
    const f = state().fixtures.find((x) => x.home === "HUL")!;
    expect(f).toMatchObject({ phase: "live", minute: 45, homeScore: 0, awayScore: 3 });
    expect(f.events.filter((e) => e.kind === "goal").map((e) => e.name).sort()).toEqual(["Calvert-Lewin", "Elvedi", "Justin"]);
  });
  it("טבלה: ניצחון שווה 3, והסכום מתאזן", () => {
    const t = state().table;
    expect(t.find((r) => r.isMe)).toMatchObject({ won: 1, total: 3, pointsFor: 11, pointsAgainst: 2 });
    expect(t.reduce((n, r) => n + r.won - r.lost, 0)).toBe(0);
  });
  it("טבלה: עימות שכבר נספר בטבלה הרשמית לא נספר שוב", () => {
    const raw = demoBundle(0);
    const [m] = raw.league.matches.filter((x) => x.event === 18 && [x.league_entry_1, x.league_entry_2].includes(725627));
    m!.finished = true;
    raw.league.standings = [{ league_entry: 725627, matches_won: 0, matches_drawn: 0, matches_lost: 1, points_for: 54, points_against: 55, total: 0 }];
    expect(compose(raw, { entryId: 716077, now: "2026-12-30T22:00:00Z" }).table.find((r) => r.isMe))
      .toMatchObject({ won: 0, lost: 1, pointsFor: 54, pointsAgainst: 55, total: 0 });
  });
  it("השחקן הפנוי הכי טוב הוא Marmoush, והיריב הבא nadav", () => {
    const s = state();
    expect(s.players[s.freeAgents[0]!]?.name).toBe("Marmoush");
    expect(s.next).toMatchObject({ gw: 19, opponent: "nadav" });
  });
  it("שער בהדגמה משנה את התוצאה", () => {
    expect(state(60_000).duels[0]!.a.score).toBe(19);
  });
});
