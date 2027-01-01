import { describe, expect, it } from "vitest";
import { demoBundle } from "@/lib/demo/demo";
import { bestLineup, choices, runnerUp, shapeOf, total } from "@/lib/league/lineup";
import { buildMarket } from "@/lib/market/market";
import { betterAt, caseOf, standing, withNews } from "@/lib/market/reasons";
import { newest, readTeamNews, TEAM_NEWS } from "@/lib/market/team-news";
import { expecter, per90 } from "@/lib/player/expected";
import { startChance } from "@/lib/player/role";
import type { Case, Parts, Pos, Rated, RawElement, Starts, TeamNews, Upcoming } from "@/lib/types";

const ME = 716077;
const raw = demoBundle(0);
const game = (opponent: string, home = true): Upcoming => ({ gw: 19, opponent, home, kickoff: null, easeDef: 0, easeAtk: 0 });
const e = (x: Partial<RawElement>): RawElement => ({ ...raw.bootstrap.elements[0]!, status: "a", news: "", element_type: 4, minutes: 1800, expected_goals: "10", expected_assists: "2", bonus: 5, yellow_cards: 0, saves: 0, defensive_contribution: 0, ...x });
/** חיובי: פתח, שלילי: נכנס מהספסל */
const played = (...m: number[]) => m.map((x, i) => ({ gw: i + 1, minutes: Math.abs(x), started: x > 0 }));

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
});

describe("מי צפוי לפתוח", () => {
  it("בלי חדשות: המשחק האחרון הכי חשוב, אחריו העונה", () => {
    const regular = startChance(played(90, 90, 90), 1), dropped = startChance(played(90, 90, -20), 1), back = startChance(played(0, 0, 90), 0.2), gone = startChance(played(0, 0, 0), 0);
    expect(regular).toBeCloseTo(0.91);
    expect(dropped).toBeCloseTo(0.63);
    expect(back).toBeGreaterThan(gone);
    expect(gone).toBe(0.02);
    expect(startChance(null, 0.5)).toBe(0.5);
    // למחזור רחוק המשחק האחרון אומר פחות
    expect(startChance(played(90, 90, -20), 1, "later")).toBeGreaterThan(dropped);
  });
  it("חדשות קודמות למשחקים האחרונים, ודיווחים חלוקים הם באמצע", () => {
    expect([withNews("yes", 0.2), withNews("no", 0.9), withNews("doubt", 0.9), withNews(undefined, 0.3)]).toEqual([0.9, 0.15, 0.7, 0.3]);
    expect([withNews("yes", 0.95), withNews("no", 0.05)]).toEqual([0.95, 0.05]);
    expect([0.9, 0.5, 0.15, 0].map((x) => standing(x).label)).toEqual(["צפוי לפתוח", "לא בטוח שיפתח", "כנראה לא יפתח", "לא משחק"]);
  });
});

describe("מה צפוי ממנו במשחק", () => {
  const { inGame } = expecter(raw.bootstrap, () => null);
  const of = (x: Partial<RawElement>, u: Upcoming) => inGame(e(x), u);
  it("חלוץ: יותר נקודות מול הגנה שנותנת יותר, ובבית", () => {
    const easy = of({}, game("CRY")), hard = of({}, game("LEE")), away = of({}, game("CRY", false));
    expect(easy.parts.attack).toBeGreaterThan(hard.parts.attack);
    expect(easy.parts.attack).toBeGreaterThan(away.parts.attack);
    expect(easy.rival.given).toBeGreaterThan(easy.rival.made);
  });
  it("שוער מול התקפה חזקה: פחות סיכוי לשער נקי, ויותר הצלות", () => {
    const keeper = { element_type: 1, expected_goals: "0", expected_assists: "0", saves: 60 };
    const weak = of(keeper, game("COV")), strong = of(keeper, game("LIV"));
    expect(weak.shutout).toBeGreaterThan(strong.shutout);
    expect(weak.parts.sheet).toBeGreaterThan(strong.parts.sheet);
    expect(weak.parts.saves).toBeLessThan(strong.parts.saves);
  });
  it("שער אחד בעשר דקות לא עושה אותו כוכב", () => {
    const star = of({}, game("CRY")), lucky = of({ minutes: 10, expected_goals: "0.8", expected_assists: "0" }, game("CRY"));
    expect(per90(e({ minutes: 10, expected_goals: "0.8" })).xg).toBeCloseTo(7.2);
    expect(lucky.parts.attack).toBeLessThan(star.parts.attack * 1.5);
  });
  it("מי שמגיע למספיק פעולות הגנה מקבל עליהן נקודות, ושוער לא", () => {
    const back = (defensive_contribution: number, element_type = 2) => of({ element_type, expected_goals: "0", defensive_contribution }, game("CRY")).parts.actions;
    expect(back(240)).toBeGreaterThan(back(100) * 3);
    expect(back(240, 1)).toBe(0);
  });
});

describe("הסיבות", () => {
  const { inGame, typical } = expecter(raw.bootstrap, () => null);
  const facts = (x: Partial<RawElement>, list: Upcoming[]) => ({ e: e(x), games: list.map((u) => ({ ...inGame(e(x), u), u })), start: 0.9, parent: null, recent: played(90, 90, 90, 90, 90), duties: [], told: undefined, transfer: undefined, typical: typical(e(x)) });
  const url = "https://example.com/a";
  it("חדשות: מה ש-FPL כתב, מה שפורסם על ההרכב, והמקור", () => {
    const told = { id: 1, starts: "no" as Starts, text: "לא בהרכב הצפוי", sources: [{ name: "א", url }] };
    expect(caseOf({ ...facts({}, [game("CRY")]), told }).news).toEqual([{ text: "לא בהרכב הצפוי", tone: "con", sources: [{ name: "א", url }] }]);
    const hurt = caseOf({ ...facts({ status: "i", news: "Knee injury - Unknown return date" }, [game("CRY")]), told }).news;
    expect(hurt.map((n) => [n.text, n.sources?.[0]?.name])).toEqual([["פציעה בברך, לא ידוע מתי יחזור", "FPL"]]);
    expect(caseOf({ ...facts({}, [game("CRY")]), parent: "CRY" }).news[0]!.text).toBe("מושאל מ-CRY, אז לא משחק נגדה");
    expect(caseOf(facts({}, [game("CRY")])).news).toEqual([]);
  });
  it("מספרים: היריבה, כמה הוא פותח ומה הוא עושה במשחק", () => {
    const forward = caseOf({ ...facts({}, [game("CRY")]), duties: [{ kind: "penalties", order: 1, acting: true }] }).numbers;
    expect(forward).toEqual([
      { text: "בבית מול CRY, שנותנת 1.9 xG", tone: "pro" }, { text: "פתח בכל 5 האחרונים", tone: "pro" },
      { text: "0.50 xG ו-0.10 xA למשחק", tone: "plain" }, { text: "בועט פנדלים", tone: "pro" }]);
    const back = caseOf(facts({ element_type: 2, expected_goals: "0", expected_assists: "0", defensive_contribution: 220 }, [game("LIV", false)])).numbers.map((n) => n.text);
    expect(back[0]).toBe("בחוץ מול LIV, שמייצרת 1.8 xG");
    expect(back[1]).toMatch(/^\d+% לשער נקי$/);
    expect(back.at(-1)).toBe("11.0 פעולות הגנה למשחק, צריך 10");
    expect(caseOf(facts({ minutes: 100 }, [])).numbers.map((n) => n.text)).toEqual(["אין לו משחק במחזור", "פתח בכל 5 האחרונים", "רק 100 דקות העונה"]);
  });
  it("במה אחד עדיף על השני: החשוב ראשון, והבדל קטן לא נאמר", () => {
    const of = (start: number, parts: Partial<Parts>): Case => ({ start, news: [], numbers: [], parts: { attack: 0, sheet: 0, saves: 0, actions: 0, bonus: 0, ...parts } });
    expect(betterAt(of(0.9, { attack: 2, bonus: 0.5 }), of(0.9, { attack: 1, bonus: 0.2, actions: 0.5 }))).toEqual(["יותר מצבים", "יותר בונוס"]);
    expect(betterAt(of(0.9, { attack: 1 }), of(0.15, { attack: 1.5 }))).toEqual(["סיכוי גבוה יותר לפתוח"]);
    expect(betterAt(of(0.9, { attack: 1.1 }), of(0.9, { attack: 1 }))).toEqual([]);
    expect(betterAt(of(0.9, { sheet: 1 }), of(0.9, { sheet: -0.2 }))).toEqual(["סיכוי טוב יותר לשער נקי"]);
    expect(betterAt(of(0.9, { sheet: 0 }), of(0.9, { sheet: -0.5 }))).toEqual(["פחות סיכון מספיגות"]);
  });
});

describe("ההרכב לפי החדשות", () => {
  const news = (starts: Record<number, Starts>, gw = 19): TeamNews => ({ gw, at: "2027-01-01T12:00:00Z", players: Object.entries(starts).map(([id, s]) => ({ id: Number(id), starts: s, text: "דיווח", sources: [] })) });
  const market = (lineups?: TeamNews, bundle = raw) => buildMarket(bundle, ME, { lineups });
  const score = (m: ReturnType<typeof market>, id: number) => m.squads[ME]!.find((p) => p.id === id)!.score;
  const plain = market();
  const first = bestLineup(plain.squads[ME]!)!;
  const forward = first.xi.at(-1)!.id;

  it("מי שלא צפוי לפתוח יורד לספסל, עם ההסבר", () => {
    const m = market(news({ [forward]: "no" }));
    expect(bestLineup(m.squads[ME]!)!.xi.map((p) => p.id)).not.toContain(forward);
    expect(m.cases[forward]).toMatchObject({ start: 0.15, news: expect.arrayContaining([expect.objectContaining({ text: "דיווח", tone: "con" })]) });
    expect(m.newsAt).toBe("2027-01-01T12:00:00Z");
  });
  it("חדשות של מחזור אחר לא משפיעות", () => {
    const m = market(news({ [forward]: "no" }, 20));
    expect(score(m, forward)).toBe(score(plain, forward));
    expect(m.newsAt).toBeNull();
  });
  it("פצוע לא משחק גם אם דווח שהוא בהרכב", () => {
    const b = structuredClone(raw);
    b.bootstrap.elements.find((x) => x.id === forward)!.status = "i";
    expect(score(market(news({ [forward]: "yes" }), b), forward)).toBe(0);
  });
  it("לכל שחקן בסגל שלי יש סיכוי לפתוח ומספרים", () => {
    for (const p of plain.squads[ME]!) { const c = plain.cases[p.id]!; expect(c.numbers.length).toBeGreaterThan(0); expect(c.start).toBeGreaterThanOrEqual(0); expect(c.start).toBeLessThanOrEqual(0.95); }
  });
});

describe("קובץ החדשות", () => {
  const player = { id: 5, starts: "yes", text: "בהרכב הצפוי", sources: [{ name: "א", url: "https://example.com" }] };
  const file = { gw: 20, at: "2027-01-05T10:00:00Z", players: [player] };
  it("שורה לא תקינה נופלת לבד, וקישור לא מאובטח לא נכנס", () => {
    expect(readTeamNews(file)).toEqual(file);
    const bad = [null, { ...player, id: "5" }, { ...player, starts: "maybe" }, { ...player, text: "" }, { ...player, text: "x".repeat(201) }];
    expect(readTeamNews({ ...file, players: [...bad, { ...player, sources: [{ name: "א", url: "javascript:alert(1)" }, { name: "ב", url: "http://a.com" }, null] }] })!.players).toEqual([{ ...player, sources: [] }]);
    for (const x of [null, "x", [], {}, { ...file, gw: "20" }, { ...file, at: "אתמול" }, { ...file, players: {} }]) expect(readTeamNews(x)).toBeNull();
  });
  it("המעודכן מבין השניים", () => {
    expect(newest(null)).toBe(TEAM_NEWS);
    expect(newest({ gw: 30, at: "2020-01-01T00:00:00Z", players: [] })).toBe(TEAM_NEWS);
    expect(newest({ gw: 30, at: "2030-01-01T00:00:00Z", players: [] }).gw).toBe(30);
  });
  it("הקובץ שבאתר תקין: כל שחקן פעם אחת, עם מקור", () => {
    expect(new Set(TEAM_NEWS.players.map((p) => p.id)).size).toBe(TEAM_NEWS.players.length);
    expect(TEAM_NEWS.players.every((p) => p.sources.length > 0)).toBe(true);
  });
});
