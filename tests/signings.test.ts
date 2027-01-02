import { describe, expect, it } from "vitest";
import { demoBundle } from "@/lib/demo/demo";
import { isDone } from "@/lib/transfers/headlines";
import { liveTransfers } from "@/lib/transfers/live-transfers";
import { findSignings, unseen } from "@/lib/transfers/signings";
import { otherMoves } from "@/lib/transfers/transfers";
import type { NewsItem, RawElement } from "@/lib/types";

const { bootstrap } = demoBundle(0);
const short = (id: number) => bootstrap.teams.find((t) => t.id === id)!.short_name;
const id = (team: string) => bootstrap.teams.find((t) => t.short_name === team)!.id;
const el = (n: number, name: string, team: string, extra: Partial<RawElement> = {}): RawElement => ({
  ...bootstrap.elements[0]!, id: n, code: n * 10, first_name: name.split(" ")[0]!, second_name: name.split(" ").slice(1).join(" "), web_name: name.split(" ").at(-1)!, team: id(team), status: "a", news: "", ...extra,
});
const before = { EVE: [10, 20], CHE: [30] };
const base = (...elements: RawElement[]) => ({ elements, teams: bootstrap.teams });
let n = 0;
const item = (title: string, extra: Partial<NewsItem> = {}): NewsItem => ({ id: `${++n}`, title, url: `https://a.com/${n}`, source: "Sky", sourceId: "sky", at: "2027-01-05T10:00:00Z", players: [], ...extra });
const inFpl = (e: RawElement) => ({ players: [{ id: e.id, name: e.web_name, team: short(e.team), type: 3 as const, ownerId: null }] });

describe("חתימות ינואר", () => {
  it("מי שעבר קבוצה ב-FPL נתפס גם בלי מעקב ובלי אף כותרת", () => {
    const moved = el(1, "Quiet Mover", "CHE");
    expect(findSignings([], base(moved, el(2, "Same Club", "EVE"), el(3, "Left Club", "CHE", { status: "u" })), [], before))
      .toMatchObject([{ id: 1, from: "EVE", to: "CHE", official: true, unsure: false }]);
  });
  it("מי שנוסף ל-FPL: עם כותרת זו חתימה, בלי כלום כנראה נוער ולא מתריעים", () => {
    const star = el(7, "New Star", "TOT", { added: "2027-01-05T12:00:00Z" }); const kid = el(8, "Academy Kid", "TOT", { added: "2027-01-05T12:00:00Z" });
    const list = findSignings([item("Spurs unveil New Star", inFpl(star))], base(star, kid), [], before);
    expect(list.map((s) => [s.name, s.unsure])).toEqual([["New Star", false], ["Academy Kid", true]]);
    expect(unseen(list, []).map((s) => s.name)).toEqual(["New Star"]);
    expect(unseen(list, list.map((s) => s.key))).toEqual([]);
  });
  it("כותרת אחת מספיקה לפני ש-FPL עדכן, ואחרי האישור נשארת שורה אחת", () => {
    const o = { names: [{ espn: 5, name: "Test Winger", team: "Ajax", type: 3 as const }] };
    const news = [item("Chelsea sign Test Winger from Ajax", o), item("Test Winger joins Chelsea", o)];
    const early = findSignings(news, base(), [], before);
    expect(early).toMatchObject([{ id: null, name: "Test Winger", from: "Ajax", to: "CHE", official: false }]);
    const later = findSignings(news, base(el(9, "Test Winger", "CHE")), [], before);
    expect(later).toMatchObject([{ id: 9, official: true }]);
    // האישור הוא חדשה בפני עצמה
    expect(unseen(later, early.map((s) => s.key))).toHaveLength(1);
  });
  it("שם שלא נמצא ב-ESPN עדיין מוצג, ומעבר החוצה מהליגה לא", () => {
    expect(findSignings([item("Hull sign Unknown Striker on loan")], base(), [], before)).toMatchObject([{ name: "Unknown Striker", to: "HUL", type: null }]);
    const e = el(1, "Old Boy", "EVE");
    expect(findSignings([item("Old Boy joins Ajax on loan", inFpl(e))], base(e), [], before)).toEqual([]);
  });
  it("שתי קבוצות בכותרת: רק כשברור מי חותמת, ורק אם היא מהליגה", () => {
    const o = (team: string) => ({ names: [{ espn: 5, name: "Test Winger", team, type: 3 as const }] });
    const to = (title: string, extra: Partial<NewsItem>) => findSignings([item(title, extra)], base(), [], before).map((s) => s.to);
    expect(to("Test Winger chooses between Arsenal and PSG with January deal AGREED", o("Juventus"))).toEqual([]);
    expect(to("Arsenal blow as PSG agree Test Winger deal", o("Juventus"))).toEqual([]);
    expect(to("Real Madrid agree deal with Man Utd to sign 16-year-old Test Winger", {})).toEqual([]);
    expect(to("Chelsea sign Test Winger ahead of Spurs", o("Juventus"))).toEqual(["CHE"]);
  });
  it("כותרת על חתימה שנסגרה מול כוונה, שאלה, מרוץ או חוזה חדש", () => {
    for (const t of ["Chelsea sign Test Winger", "Here we go! Winger to Spurs", "Winger completes Everton move", "Leeds announce signing of Winger", "Winger undergoes medical at Forest"]) expect([t, isDone(t)]).toEqual([t, true]);
    for (const t of ["Chelsea want to sign Winger", "Should Arsenal sign Winger?", "Spurs join race to sign Winger", "Winger signs new contract", "Chelsea set to complete signing of Winger", "Everton sign new kit deal", "Winger rejects Spurs", "Man Utd could sign Winger"]) expect([t, isDone(t)]).toEqual([t, false]);
  });
  it("מה שאושר במעקב מופיע גם כשאין חתימות, ומי שכבר ברשימת החתימות לא חוזר פעמיים", () => {
    const now = Date.parse("2027-01-05T12:00:00Z");
    const quiet = liveTransfers([], base(), now);
    const names = (list: { name: string }[]) => list.map((t) => t.name);
    const all = names(quiet.filter((t) => t.stage === "official"));
    expect(all.length).toBeGreaterThan(0);
    expect(names(otherMoves(quiet, findSignings([], base(), quiet, before)))).toEqual(all);
    const [first] = quiet.filter((t) => t.stage === "official" && t.dir === "in");
    const e = el(9, first!.name, first!.to!, { added: "2027-01-05T08:00:00Z" });
    const live = liveTransfers([], base(e), now);
    const signed = findSignings([], base(e), live, before);
    expect(names(signed)).toEqual([first!.name]);
    expect(names(otherMoves(live, signed))).toEqual(all.filter((n) => n !== first!.name));
  });
  it("בלי קוד קבוע אין למה להשוות", () => expect(findSignings([], base(el(1, "No Code", "CHE", { code: undefined })), [], before)).toEqual([]));
});
