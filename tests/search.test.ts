import { describe, expect, it } from "vitest";
import { compose } from "@/lib/league/compose";
import { demoBundle } from "@/lib/demo/demo";
import { searchPlayers } from "@/lib/text";

const raw = demoBundle(0);
const state = compose(raw, { entryId: 716077, now: "2026-12-29T20:36:00Z", extra: raw.bootstrap.elements.map((e) => e.id) });
const all = Object.values(state.players);
const first = (q: string) => searchPlayers(all, q)[0]?.name;

describe("חיפוש שחקנים", () => {
  it.each([
    ["מרמוש", "Marmoush"], ["הינקאפיה", "Hincapie"], ["טילמנס", "Tielemans"], ["צ'רקי", "Cherki"], ["קרופי", "Kroupi.Jr"],
    ["וירץ", "Wirtz"], ["גוסטו", "Gusto"], ["מאטסן", "Maatsen"], ["ואן הקה", "Van Hecke"],
    ["הולאנד", "Haaland"], ["מדיסון", "Maddison"], ["סולאנקה", "Solanke"], ["דלאפ", "Delap"], ["טברנייה", "Tavernier"],
  ])("בעברית: %s", (q, name) => expect(first(q)).toBe(name));
  it("שמות שנשמעים דומה מופיעים יחד", () => {
    expect(searchPlayers(all, "סאליבה").map((p) => p.name)).toEqual(expect.arrayContaining(["Saliba", "Silva"]));
  });
  it.each([["odeg", "Ødegaard"], ["gyok", "Gyökeres"], ["lewin", "Calvert-Lewin"], ["guehi", "Guéhi"], ["zzz", undefined]])(
    "באנגלית: %s", (q, name) => expect(first(q)).toBe(name));
});

describe("המשחקים הבאים", () => {
  it("לברנטפורד: פאלאס בבית, ארסנל בחוץ, ברייטון בבית", () => {
    expect(state.upcoming[4]!.map((u) => [u.gw, u.opponent, u.home])).toEqual([[19, "CRY", true], [20, "ARS", false], [21, "BHA", true]]);
  });
  it("לכל קבוצה שלושה משחקים", () => {
    expect(Object.values(state.upcoming).map((u) => u.length)).toEqual(Array(20).fill(3));
  });
});
