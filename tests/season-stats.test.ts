import { describe, expect, it } from "vitest";
import { demoBundle } from "@/lib/demo/demo";
import { bestLineup, choices, runnerUp, shapeOf, total } from "@/lib/league/lineup";
import { buildSeasonStats, COLUMNS, columnsFor, placesOf, rankRows, showValue, valueOf } from "@/lib/league/season-stats";
import { buildMarket } from "@/lib/market/market";
import { reasonsFor } from "@/lib/market/reasons";
import type { Pos, Rated, RawElement, SeasonRow, Upcoming } from "@/lib/types";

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

describe("למה ההרכב הזה", () => {
  const squad = (s: Record<Pos, number[]>): Rated[] => { let id = 0; return ([1, 2, 3, 4] as Pos[]).flatMap((type) => s[type].map((score) => ({ id: ++id, type, score }))); };
  it("כל פותח מול המחליף החוקי הכי טוב, וכל מחליף מול מי שהיה יוצא", () => {
    const l = bestLineup(squad({ 1: [3, 2], 2: [5, 5, 5, 1, 1], 3: [6, 6, 6, 6, 2], 4: [7, 4, 3] }))!;
    expect(shapeOf(l.xi)).toBe("3-4-3");
    const why = choices(l);
    expect(why.get(1)).toMatchObject({ other: { id: 2 }, gap: 1 });
    // מגן מתוך שלושה מוחלף רק במגן, גם אם יש קשר טוב יותר בספסל
    expect(why.get(3)!.other).toMatchObject({ type: 2 });
    expect(why.get(15)!.other).toMatchObject({ id: 12, score: 2 });
    expect(why.get(12)).toMatchObject({ other: { id: 15 }, gap: 1 });
    expect([...why.values()].every((c) => c.gap >= 0)).toBe(true);
  });
  it("המערך השני: מי נכנס, מי יוצא ובכמה פחות", () => {
    const s = squad({ 1: [3, 2], 2: [5, 5, 5, 1, 1], 3: [6, 6, 6, 6, 2], 4: [7, 4, 3] });
    const second = runnerUp(s)!;
    expect(second).toMatchObject({ shape: "3-5-2", gap: 1, enter: [{ id: 12 }], leave: [{ id: 15 }] });
    expect(total(bestLineup(s)!.xi)).toBe(3 + 15 + 24 + 14);
  });
  const e = (x: Partial<RawElement>) => ({ ...demoBundle(0).bootstrap.elements[0]!, status: "a", news: "", form: "5.0", element_type: 4, ...x });
  const game = (easeAtk: number): Upcoming => ({ gw: 19, opponent: "HUL", home: true, kickoff: null, easeDef: 0, easeAtk });
  const facts = { ease: (u: Upcoming) => u.easeAtk, blocked: () => false, average: 4.5, recent: null, duties: [], moving: false };
  it("סיבות לפי מה שנכנס לחישוב", () => {
    expect(reasonsFor({ ...facts, e: e({}), games: [game(0.4)], duties: [{ kind: "penalties", order: 1, acting: true }] })).toEqual([
      { text: "משחק נוח בבית מול HUL", tone: "pro" }, { text: "כושר 5.0", tone: "pro" }, { text: "4.5 נק' למחזור העונה", tone: "pro" }, { text: "בועט פנדלים", tone: "pro" }]);
    expect(reasonsFor({ ...facts, e: e({ status: "i", news: "Knee injury - Unknown return date", form: "1.0" }), games: [], average: 1 }).map((r) => r.tone)).toEqual(["con", "con", "con", "con"]);
    expect(reasonsFor({ ...facts, e: e({}), games: [game(0)], blocked: () => true })[0]).toMatchObject({ tone: "con" });
  });
  it("לכל שחקן בסגל שלי יש סיבות", () => {
    const m = buildMarket(demoBundle(0), 716077);
    expect(m.squads[716077]!.every((p) => m.reasons[p.id]!.length > 0)).toBe(true);
  });
});
