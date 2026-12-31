import { afterEach, describe, expect, it, vi } from "vitest";
import { compareMetrics, leadersOf } from "@/lib/player/compare";
import { compose } from "@/lib/league/compose";
import { demoBundle, demoHistory } from "@/lib/demo/demo";
import { readHistory } from "@/lib/league/season";
import { createLeagueStore } from "@/stores/league-store";

const state = compose(demoBundle(0), { entryId: 716077, now: "2026-12-29T20:36:00Z" });
const barry = { p: state.players[249]!, games: readHistory(demoHistory(249)) };
const lewin = { p: state.players[346]!, games: undefined };
const keeper = { p: state.players[82]!, games: readHistory(demoHistory(249)) };

describe("השוואת שחקנים", () => {
  it("מדגיש את המוביל, ולא משווה כשחסר נתון", () => {
    const m = compareMetrics([barry, lewin]);
    const of = (key: string) => m.find((x) => x.key === key)!;
    expect(of("total").values).toEqual([78, 92]);
    expect(leadersOf(of("total"))).toEqual([1]);
    expect(of("goals")).toMatchObject({ values: [7, null], extra: ["xG 10.0", null] });
    expect(leadersOf(of("goals"))).toEqual([]);
  });
  it("שוויון אחרי עיגול הוא לא הובלה", () => {
    expect(leadersOf({ key: "x", label: "", digits: 1, values: [4.44, 4.41] })).toEqual([]);
    expect(leadersOf({ key: "x", label: "", digits: 1, values: [4.4, 4.4, 3] })).toEqual([0, 1]);
  });
  it("מדדים לפי עמדה: אין שערים לשוער ואין שער נקי לחלוץ", () => {
    const m = compareMetrics([keeper, barry]);
    expect(m.find((x) => x.key === "goals")!.values[0]).toBeNull();
    expect(m.find((x) => x.key === "sheets")!.values[1]).toBeNull();
  });
});

describe("חלון ההשוואה", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("עד 3 שחקנים, בלי כפילויות, וטוען פירוט לכל אחד פעם אחת", async () => {
    const f = vi.fn(async (_: string) => Response.json({ games: [], schedule: [] }));
    vi.stubGlobal("fetch", f);
    const store = createLeagueStore(state);
    store.getState().setCompare([249, 249, 346]);
    await vi.waitFor(() => expect(Object.keys(store.getState().details)).toHaveLength(2));
    store.getState().setCompare([249, 346, 82, 144]);
    expect(store.getState().compare).toEqual([249, 346, 82]);
    expect(f.mock.calls.map(([u]) => u)).toEqual(["/api/players/249", "/api/players/346", "/api/players/82"]);
  });
});
