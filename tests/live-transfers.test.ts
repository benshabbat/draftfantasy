import { describe, expect, it, vi } from "vitest";
import { demoBundle } from "@/lib/demo/demo";
import { clubsIn, goalsIn, namesIn, readMove, readStage } from "@/lib/transfers/headlines";
import { consensus, liveTransfers } from "@/lib/transfers/live-transfers";
import { buildMarket } from "@/lib/market/market";
import { createMatcher } from "@/lib/match/match-players";
import type { NewsItem, Outsider, RawElement } from "@/lib/types";
vi.mock("server-only", () => ({}));
// כרטיסים קבועים: הרשימה האמיתית משתנה כל יום, והבדיקות כאן על הלוגיקה ולא עליה
vi.mock("@/lib/transfers/january", async (original) => {
  const real = await original<typeof import("@/lib/transfers/january")>();
  const loan = { dir: "move", name: "Loan Striker", find: "loan striker", from: "AVL", to: null, stage: "interest", note: "", draft: "", source: { name: "x", url: "https://x.com" } };
  return { ...real, LOANS: [...real.LOANS, { find: "loan striker", team: "AVL", parent: "CHE" }], TRANSFERS: [loan, ...real.TRANSFERS].map((t) => (t.name === "Cody Gakpo" ? { ...t, stage: "interest", to: "TOT", checked: undefined } : t.name === "Lamine Camara" ? { ...t, stage: "talks", checked: "2026-12-31T07:35:00Z" } : t)) };
});

const { bootstrap } = demoBundle(0);
const NOW = Date.parse("2027-01-03T12:00:00Z");
let n = 0;
const item = (title: string, who?: number | Outsider, at = "2027-01-03T08:00:00Z"): NewsItem => ({
  id: `${++n}`, title, url: `https://a.com/${n}`, source: "x", sourceId: "x", at,
  players: typeof who === "number" ? [{ id: who, name: "p", team: "MCI", type: 3, ownerId: null }] : [],
  ...(typeof who === "object" ? { names: [who] } : null),
});
const run = (items: NewsItem[], b = bootstrap, now = NOW) => liveTransfers(items, b, now);
const get = (name: string, items: NewsItem[], b = bootstrap, now = NOW) => run(items, b, now).find((t) => t.name === name)!;
const patch = (id: number, extra: Partial<RawElement>) => ({ ...bootstrap, elements: bootstrap.elements.map((e) => (e.id === id ? { ...e, ...extra } : e)) });
const winger: Outsider = { espn: 9, name: "Test Winger", team: "Ajax", type: 3 };

describe("קריאת כותרת", () => {
  it("קבוצות: כינויים, Inter מול Milan, ויעד מפורש", () => {
    expect(clubsIn("Spurs and Man Utd eye Inter Milan striker").map((c) => c.team)).toEqual(["TOT", "MUN", "Inter"]);
    expect(clubsIn("Cherki to Chelsea? Man City respond")).toEqual([{ team: "CHE", direct: true }, { team: "MCI", direct: false }]);
    expect(clubsIn("Sporting director leaves; Inter Miami sign")).toEqual([]);
  });
  it("שלב, כולל שלילה כפולה", () => {
    const list = ["Star signs new five-year contract", "Newcastle offer rejected", "Here we go! Deal agreed", "Man Utd open to offers for him", "He wants to leave", "Forest submit £40m bid", "Spurs keen on him", "Don't rule out him leaving", "Derby ends in draw", "Spurs agree Winger deal", "Man Utd set to agree Winger deal"];
    expect(list.map(readStage)).toEqual(["stays", "unlikely", "agreed", "for_sale", "wants_out", "talks", "interest", "interest", null, "agreed", "talks"]);
  });
  it("דעה של פרשן היא לא דיווח, וחוזה ראשון הוא לא מעבר", () => {
    expect(["Arsenal tipped to sign Vinicius Junior", "Tottenham urged to sell first-team star"].map(readStage)).toEqual([null, null]);
    expect(["Dowman signs first professional Arsenal contract after turning 17", "Star celebrates birthday with first pro deal"].map(readStage)).toEqual(["stays", "stays"]);
  });
  it("לאן: מי שחותם או מי שכתוב במפורש, ולא הקבוצה שהוא כבר שלה", () => {
    const teams = (title: string, ...own: string[]) => goalsIn(title, own).teams;
    expect(teams("Chelsea sign winger ahead of Spurs")).toEqual(["CHE"]);
    expect(teams("Arsenal blow as PSG agree Yildiz deal", "Juventus")).toEqual(["PSG"]);
    expect(teams("Yildiz chooses between Arsenal and PSG", "Juventus")).toEqual(["ARS", "PSG"]);
    expect(teams("Villa latest: Chelsea feel onus on Villa to sort Garnacho future amid Roma interest", "AVL", "CHE")).toEqual(["Roma"]);
  });
  it("סוכם רק כשברור עם מי, ומי שסיכם בחו\"ל לא בדרך לליגה", () => {
    const read = (title: string) => readMove(title, ["Juventus"], true);
    expect(read("Kenan Yildiz chooses between Arsenal and PSG with January deal AGREED")).toBe("interest");
    expect(read("PSG agree Yildiz deal")).toBe("unlikely");
    expect(read("PSG open talks for Yildiz")).toBeNull();
    expect(read("Arsenal agree deal for Yildiz")).toBe("agreed");
    expect(read("Yildiz medical booked")).toBe("agreed");
    expect(readMove("PSG agree Yildiz deal", ["MUN"], false)).toBe("agreed");
  });
  it("שמות בלי קבוצות ובלי מילים כלליות", () => {
    expect(namesIn("Fabrizio Romano: Man Utd want Igor Matanović")).toEqual(["Igor Matanović"]);
    expect(namesIn("Aston Villa's January Transfer plans")).toEqual([]);
  });
  it("שם פרטי אחר הוא שחקן אחר", () => {
    const match = createMatcher([{ id: 1, web_name: "Diomande", first_name: "Ousmane", second_name: "Diomande" }]);
    expect([match("Yan Diomande to Spurs"), match("Forest star Diomande ill"), match("Ousmane Diomande ill")]).toEqual([[], [1], [1]]);
  });
});

describe("רשימת מעברים שמתעדכנת לבד", () => {
  it("כותרת אחת לא מספיקה, שתיים שמסכימות כן", () => {
    expect(consensus([item("Medical booked")])).toBeNull();
    expect(consensus([item("Medical booked"), item("Deal agreed")])?.stage).toBe("agreed");
    expect(consensus([item("Bid submitted"), item("Spurs keen")])?.stage).toBe("interest");
    expect(consensus([item("Bid submitted"), item("Bid rejected")])).toBeNull();
  });
  it("הכותרות משנות שלב ויעד, ולא מורידות מגעים לעניין", () => {
    const up = get("Cody Gakpo", [item("Gakpo to Everton: deal agreed", 367), item("Gakpo set for Everton medical", 367)]);
    expect(up).toMatchObject({ stage: "agreed", was: "interest", to: "EVE", auto: "headlines", id: 367 });
    const same = get("Maxi Araújo", [item("Forest keen on Maxi Araujo"), item("Forest eye Maxi Araujo")]);
    expect(same).toMatchObject({ stage: "talks", auto: null });
  });
  it("כל הסבר והשעה שלו: כותרת שקדמה לבדיקה לא משנה שלב, ואחריה כן", () => {
    const at = "2026-12-30T20:00:00Z"; const now = Date.parse("2026-12-31T09:00:00Z");
    expect(get("Cody Gakpo", [item("Gakpo Everton medical", 367, at), item("Gakpo deal agreed", 367, at)], bootstrap, now)).toMatchObject({ stage: "agreed", noted: "2026-12-30T12:54:00Z" });
    expect(get("Lamine Camara", [item("Lamine Camara medical", undefined, at), item("Lamine Camara deal agreed", undefined, at)], bootstrap, now)).toMatchObject({ stage: "talks", auto: null, noted: "2026-12-31T07:35:00Z" });
  });
  it("כותרת על שני שחקנים לא נספרת", () => {
    const two = { ...item("deal agreed", 367), players: [367, 144].map((id) => ({ id, name: "p", team: "LIV", type: 3 as const, ownerId: null })) };
    expect(get("Cody Gakpo", [two, { ...two, id: "b" }]).auto).toBeNull();
  });
  it("שני שחקנים מחוץ לליגה בכותרת אחת, כשכתוב רק שם המשפחה", () => {
    const both = item("Arsenal: Ornstein drops bombshell on Nusa, Camara transfers with deal agreed");
    expect(get("Lamine Camara", [both, { ...both, id: "b" }]).auto).toBeNull();
  });
  it("הקבוצה שהשאילה אותו היא לא יעד", () => {
    const team = bootstrap.teams.find((t) => t.short_name === "AVL")!.id;
    const loaned = { ...bootstrap, elements: [...bootstrap.elements, { ...bootstrap.elements[0]!, id: 9002, first_name: "Loan", second_name: "Striker", web_name: "Striker", team, status: "a", news: "" }] };
    const goal = (club: string) => get("Loan Striker", [item(`${club} want Striker`, 9002), item(`Striker to ${club}`, 9002)], loaned).to;
    expect(goal("Everton")).toBe("EVE");
    expect(goal("Chelsea")).toBeNull();
  });
  it("רק FPL קובע רשמי: עזב את הליגה, החליף קבוצה, או נוסף למשחק", () => {
    expect(get("Cody Gakpo", [], patch(367, { status: "u", news: "Has joined AC Milan permanently" }))).toMatchObject({ stage: "official", to: "Milan", auto: "fpl" });
    const added = { ...bootstrap, elements: [...bootstrap.elements, { ...bootstrap.elements[0]!, id: 9001, first_name: "Maximiliano", second_name: "Araújo", web_name: "Maxi Araújo", team: 16, status: "a", news: "", added: "2027-01-02T10:00:00Z" }] };
    expect(get("Maxi Araújo", [], added)).toMatchObject({ stage: "official", auto: "fpl", id: 9001 });
  });
  it("שחקן חדש נוסף לבד משתי כותרות, רק עם יעד בליגה", () => {
    const got = get("Test Winger", [item("Chelsea eye Test Winger", winger), item("Test Winger: Chelsea keen", winger)]);
    expect(got).toMatchObject({ dir: "in", from: "Ajax", to: "CHE", type: 3, stage: "interest", auto: "new", id: null });
    expect(get("Test Winger", [item("Chelsea eye Test Winger", winger)])).toBeUndefined();
    expect(get("Test Winger", [item("Milan eye Test Winger", winger), item("Milan keen on Test Winger", winger)])).toBeUndefined();
  });
  it("עניין שנשתק שבוע יורד, אבל לא כשהכותרות לא נטענו", () => {
    const later = Date.parse("2027-01-12T12:00:00Z");
    expect(get("Cody Gakpo", [item("Other news", undefined, "2027-01-12T08:00:00Z")], bootstrap, later)).toMatchObject({ stage: "unlikely", was: "interest" });
    expect(get("Cody Gakpo", [], bootstrap, later).stage).toBe("interest");
  });
  it("השוק משתמש ברשימה החיה", () => {
    const m = buildMarket(demoBundle(0), 716077, { known: run([item("Gakpo to Everton: deal agreed", 367), item("Gakpo Everton medical", 367)]) });
    expect(m.transferIds["Cody Gakpo"]).toBe(367);
  });
});

describe("ESPN", () => {
  it("כותרת עם שחקן מתויג שמוזכר בה, ובלי תיוגים אחרים", async () => {
    vi.doMock("next/cache", () => ({ cacheLife() {} }));
    const { parseEspn } = await import("@/lib/server/news");
    const tag = (description: string) => ({ type: "athlete", description });
    expect(parseEspn({ articles: [{ headline: "Clubs eye move for Zaïre-Emery", published: "2026-12-30T23:03:00Z", links: { web: { href: "https://espn.com/1" } }, categories: [tag("Warren Zaïre-Emery"), tag("Amad Diallo")] }, { headline: "bad" }] }))
      .toEqual([{ title: "Clubs eye move for Zaïre-Emery", url: "https://espn.com/1", at: "2026-12-30T23:03:00Z", tags: ["Warren Zaïre-Emery"] }]);
  });
});
