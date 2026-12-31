import { describe, expect, it } from "vitest";
import { demoBundle, demoLineups } from "@/lib/demo/demo";
import { readLineup, rowsOf, subMinutes, xiRole, type RawRoster } from "@/lib/match/match-lineup";
import type { TimelineEvent } from "@/lib/types";

const raw = demoBundle(0);
const POS = ["G", "RB", "CD-R", "CD-L", "LB", "DM-L", "DM-R", "RM", "AM", "LM", "F"];
const team = (id: string, names: string[] = [], formation = "4-2-3-1"): RawRoster => ({
  team: { id }, formation,
  roster: [
    ...POS.map((abbreviation, i) => ({ starter: true, jersey: String(i + 1), athlete: { displayName: names[i] ?? `Zz${id} Qq${i}` }, position: { abbreviation } })),
    { starter: false, jersey: "20", athlete: { displayName: names[11] ?? `Zz${id} Bench` }, position: { abbreviation: "SUB" } },
  ],
});
const f = { team_h: 11, team_a: 13 };
const espn = (t: number) => ({ 11: 306, 13: 357 })[t];

describe("הרכבי המשחקים", () => {
  const names = (xi: { pos: string }[][]) => xi.map((r) => r.map((p) => p.pos));
  const at = (...pos: string[]) => pos.map((p) => ({ pos: p, place: 0 }));

  it("המערך קובע את השורות, ובכל שורה משמאל לימין", () => {
    expect(names(rowsOf(at(...POS), "4-2-3-1"))).toEqual([["G"], ["LB", "CD-L", "CD-R", "RB"], ["DM-L", "DM-R"], ["LM", "AM", "RM"], ["F"]]);
  });
  it("שלושה בלמים עם מגני כנף", () => {
    expect(names(rowsOf(at("G", "RWB", "CD-R", "CD", "CD-L", "LWB", "CM-L", "CM-R", "AM-R", "AM-L", "F"), "3-4-2-1")))
      .toEqual([["G"], ["CD-L", "CD", "CD-R"], ["LWB", "CM-L", "CM-R", "RWB"], ["AM-L", "AM-R"], ["F"]]);
  });
  it("תפקידים כלליים: מסדרים לפי מספר המקום", () => {
    // סנדרלנד מול יונייטד, 30.12, שעה לפני המשחק
    const xi = [[1, "G"], [4, "D"], [6, "D"], [5, "D"], [10, "M"], [2, "M"], [8, "M"], [7, "M"], [11, "M"], [3, "M"], [9, "F"]].map(([place, pos]) => ({ place: Number(place), pos: String(pos) }));
    expect(rowsOf(xi, "3-4-2-1").map((r) => r.map((p) => p.place))).toEqual([[1], [4, 5, 6], [3, 8, 7, 2], [11, 10], [9]]);
  });
  it("שני חלוצים מאחורי אחד הם שורה נפרדת", () => {
    expect(names(rowsOf(at("G", "CD", "CD-L", "CD-R", "CM-L", "CM-R", "LM", "RM", "F", "CF-L", "CF-R"), "3-4-2-1")).slice(2))
      .toEqual([["LM", "CM-L", "CM-R", "RM"], ["CF-L", "CF-R"], ["F"]]);
  });
  it("בלי מערך תקין כולם עדיין על המגרש", () => {
    for (const bad of [undefined, "", "4-4", "x-y"]) expect(rowsOf(at(...POS), bad).flat()).toHaveLength(11);
  });
  it("אין הרכב עד ששתי הקבוצות פרסמו 11", () => {
    expect(readLineup([], f, raw.bootstrap.elements, espn)).toBeNull();
    expect(readLineup([team("306")], f, raw.bootstrap.elements, espn)).toBeNull();
    expect(readLineup([team("306"), { ...team("357"), roster: team("357").roster!.slice(0, 5) }], f, raw.bootstrap.elements, espn)).toBeNull();
  });
  it("מזהה את השחקן, ומי פותח, על הספסל או בחוץ", () => {
    const squad = raw.bootstrap.elements.filter((e) => e.team === 13);
    const full = squad.slice(0, 12).map((e) => `${e.first_name} ${e.second_name}`);
    const lineup = readLineup([team("357", full), team("306")], f, raw.bootstrap.elements, espn)!;
    expect(xiRole(lineup.a, squad[0]!.id)).toBe("start");
    expect(xiRole(lineup.a, squad[11]!.id)).toBe("bench");
    expect(xiRole(undefined, 1)).toBeNull();
  });
  it("לא קובע שמישהו מחוץ לסגל כשיש שם שלא זוהה", () => {
    const side = { formation: null, rows: [[{ id: 1, name: "A", shirt: "1" }]], bench: [] };
    expect(xiRole(side, 9)).toBe("out");
    expect(xiRole({ ...side, bench: [{ id: null, name: "?", shirt: "" }] }, 9)).toBeNull();
  });
  it("בהדגמה: ההרכבים האמיתיים של 29.12, במערך שפורסם", () => {
    const all = demoLineups(raw);
    expect(Object.keys(all)).toEqual(["174", "176", "180"]);
    for (const side of Object.values(all).flatMap((l) => [l.h, l.a])) {
      expect(side.rows.slice(1).map((r) => r.length).join("-")).toBe(side.formation);
      expect(side.bench).toHaveLength(9);
    }
  });
  it("דקות החילוף, גם למי שלא זוהה", () => {
    const sub = { kind: "sub", minute: "60", who: { id: null, name: "In" }, other: { id: 5, name: "Out" } } as TimelineEvent;
    expect(subMinutes({ id: null, name: "In", shirt: "" }, [sub])).toEqual({ on: "60", off: null });
    expect(subMinutes({ id: 5, name: "x", shirt: "" }, [sub])).toEqual({ on: null, off: "60" });
  });
});
