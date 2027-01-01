import { describe, expect, it } from "vitest";
import { demoBundle } from "@/lib/demo/demo";
import { buildSeasonStats, COLUMNS, columnsFor, placesOf, rankRows, showValue, valueOf } from "@/lib/league/season-stats";
import type { RawElement, SeasonRow } from "@/lib/types";

const row = (id: number, x: Partial<SeasonRow>): SeasonRow => ({ id, name: `p${id}`, team: "ARS", type: 4, ownerId: null, points: 0, form: 0, minutes: 900, starts: 10, goals: 0, xg: 0, assists: 0, xa: 0, cleanSheets: 0, conceded: 0, saves: 0, defActions: 0, tackles: 0, bonus: 0, yellow: 0, ...x });
const col = (id: string) => COLUMNS.find((c) => c.id === id)!;
const ids = (l: { id: number }[]) => l.map((x) => x.id);

describe("סטטיסטיקה", () => {
  it("קורא את המספרים של FPL, בלי מי שעזב או לא שיחק, וסוכם לפי סגל", () => {
    const raw = demoBundle(0);
    const [a, b, c] = raw.bootstrap.elements as [RawElement, RawElement, RawElement];
    const me = raw.league.league_entries.find((e) => e.entry_id === 716077)!, other = raw.league.league_entries.find((e) => e.entry_id !== 716077)!;
    const play = (e: RawElement) => ({ ...e, status: "a", minutes: 900, goals_scored: 4, expected_goals: "2.50" });
    const got = buildSeasonStats({ ...raw, bootstrap: { ...raw.bootstrap, elements: [play(a), { ...play(b), status: "u" }, { ...c, minutes: 0 }] },
      ownership: { element_status: [a, b, c].map((e) => ({ element: e.id, owner: 716077, status: "o" })) },
      league: { ...raw.league, matches: [{ event: 1, finished: true, started: true, league_entry_1: other.id, league_entry_2: me.id, league_entry_1_points: 40, league_entry_2_points: 55 }, { event: 2, finished: false, started: false, league_entry_1: me.id, league_entry_2: other.id, league_entry_1_points: 0, league_entry_2_points: 0 }] } });
    expect(got.rows).toMatchObject([{ id: a.id, goals: 4, xg: 2.5 }]);
    expect(got.managers.find((m) => m.entryId === 716077)).toMatchObject({ goals: 4, xg: 2.5, scores: [55] });
  });
  it("ל-90 דקות: מי ששיחק מעט לא נכנס, ובסכום כן", () => {
    const rows = [row(1, { goals: 10, minutes: 1800 }), row(2, { goals: 8, minutes: 900 }), row(3, { goals: 1, minutes: 30 })];
    expect(ids(rankRows(rows, col("goals"), "total"))).toEqual([1, 2, 3]);
    expect(ids(rankRows(rows, col("goals"), "per90"))).toEqual([2, 1]);
    expect(valueOf(col("goals"), rows[1]!, "per90")).toBeCloseTo(0.8);
    expect(ids(rankRows(rows, col("goals"), "total", true))).toEqual([3, 2, 1]);
  });
  it("ספיגות: פחות זה טוב יותר", () => expect(ids(rankRows([row(1, { conceded: 9 }), row(2, { conceded: 3 })], col("conceded"), "total"))).toEqual([2, 1]));
  it("העמודות מתאימות לעמדה", () => {
    expect(columnsFor(1).map((c) => c.id)).toContain("saves");
    expect(columnsFor(1).map((c) => c.id)).not.toContain("goals");
    expect(columnsFor(0).map((c) => c.id)).not.toContain("saves");
  });
  it("הפרש מ-xG עם סימן, ובלי מינוס אפס", () => expect([1.24, -1.24, -0.01, 0.01].map((v) => showValue(col("luck"), v))).toEqual(["+1.2", "-1.2", "0.0", "0.0"]));
  it("שוויון בין סגלים נותן אותו מקום", () => {
    const m = (entryId: number, goals: number) => ({ entryId, points: 0, form: 0, goals, xg: 0, assists: 0, xa: 0, defActions: 0, bonus: 0, scores: [] });
    const place = (e: number) => placesOf([m(1, 5), m(2, 5), m(3, 9)], e).find((p) => p.id === "goals")!.place;
    expect([place(1), place(2), place(3)]).toEqual([2, 2, 1]);
  });
});
