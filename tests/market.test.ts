import { describe, expect, it } from "vitest";
import { demoBundle } from "@/lib/demo/demo";
import { TRANSFERS } from "@/lib/transfers/january";
import { hasCrest } from "@/lib/crests";
import { isBack, isInjury } from "@/lib/player/availability";
import { buildMarket } from "@/lib/market/market";
import { dutiesByPlayer } from "@/lib/player/set-pieces";
import { easeLevel, easeOf, teamStrength } from "@/lib/league/strength";
import { byStage, groupOf, inStage, loanedFrom, readSignal, sourcesOf, stageOptions, track, transferFor, trending } from "@/lib/transfers/transfers";
import type { NewsItem, Stage } from "@/lib/types";
import { hotPicks, replacementFor, roundReplacement, roundSwaps } from "@/lib/market/swaps";

const raw = demoBundle(0);
const market = buildMarket(raw, 716077);
const name = (id: number | null) => raw.bootstrap.elements.find((e) => e.id === id)?.web_name;

describe("המלצות", () => {
  it("רק פנויים, ומסודרים מהטוב לחלש בכל עמדה", () => {
    const owner = new Map(raw.ownership.element_status.map((o) => [o.element, o.owner]));
    for (const r of market.recommended) expect(owner.get(r.id)).toBeNull();
    for (const t of [2, 3, 4]) {
      const s = market.recommended.filter((r) => r.type === t).map((r) => r.score);
      expect(s).toEqual([...s].sort((a, b) => b - a));
    }
  });
  it("מושאל לא משחק נגד הקבוצה שלו: Marmoush מוזהר ויורד בדירוג, בלי לחכות ש-FPL יסמן", () => {
    const rec = market.recommended.find((r) => r.id === 401)!;
    expect(rec.cons).toContain("לא משחק במחזור 19, מושאל מ-MCI");
    const b = structuredClone(raw);
    b.bootstrap.teams.find((t) => t.short_name === "TOT")!.short_name = "XXX";
    expect(rec.score).toBeLessThan(buildMarket(b, 716077).recommended.find((r) => r.id === 401)!.score * 0.8);
    const listed = raw.bootstrap.elements.filter((e) => loanedFrom({ name: e.web_name, fullName: `${e.first_name} ${e.second_name}`, team: raw.bootstrap.teams.find((t) => t.id === e.team)!.short_name }));
    expect(listed.map((e) => e.web_name).sort()).toMatchInlineSnapshot(`
      [
        "Danso",
        "Marmoush",
      ]
    `);
    expect(loanedFrom({ name: "Marmoush", fullName: "Omar Marmoush", team: "MCI" })).toBeNull();
  });
  it("לא מציע להחליף את Kroupi, ובלי ההגנה הוא היה הראשון ברשימה", () => {
    const rec = market.recommended.find((r) => r.type === 3)!;
    expect(name(replacementFor(rec, market.mine, [78]))).not.toBe("Kroupi.Jr");
    expect(name(replacementFor(rec, market.mine, []))).toBe("Kroupi.Jr");
  });
  it("מושאל שלא יכול לשחק נגד הקבוצה שלו נשאר ברשימה, עם אזהרה", () => {
    const b = structuredClone(raw);
    b.bootstrap.elements.find((e) => e.id === 401)!.status = "n";
    expect(buildMarket(b, 716077).recommended.find((r) => r.id === 401)!.cons.some((c) => c.startsWith("לא משחק"))).toBe(true);
  });
  it("פצוע לא מומלץ", () => {
    const b = structuredClone(raw);
    b.bootstrap.elements.find((e) => e.id === 401)!.status = "i";
    expect(buildMarket(b, 716077).recommended.some((r) => r.id === 401)).toBe(false);
  });
  it("מי שנוסף אחרי פתיחת החלון מופיע כעדכון", () => {
    const b = structuredClone(raw);
    b.bootstrap.elements[0]!.added = "2027-01-04T10:00:00Z";
    b.bootstrap.elements[1]!.added = "2026-12-27T10:00:00Z";
    expect(buildMarket(b, 716077).updates.filter((u) => u.kind === "new").map((u) => u.playerId)).toEqual([b.bootstrap.elements[0]!.id]);
  });
});

describe("כדורים נייחים", () => {
  const duties = dutiesByPlayer(raw);
  const kinds = (id: number) => (duties.get(id) ?? []).filter((d) => d.acting).map((d) => d.kind);
  it("Garner ראשון בקרנות ובחופשיות, ושני בפנדלים", () => {
    expect(duties.get(239)).toEqual([
      { kind: "penalties", order: 2, acting: false }, { kind: "corners", order: 1, acting: true }, { kind: "freeKicks", order: 1, acting: true },
    ]);
  });
  it("כש-Mateta פצוע, Nketiah בועט הפנדלים בפועל", () => {
    expect(kinds(223)).toEqual([]);
    expect(kinds(224)).toEqual(["penalties"]);
  });
  it("רשימת הפנויים: רק פנויים וכשירים, ו-Garner ביניהם", () => {
    const names = market.freeTakers.map(name);
    expect(names).toContain("Garner");
    expect(names).toContain("Clarke");
    expect(names).not.toContain("Xhaka");
    expect(names).not.toContain("Cherki");
  });
  it("20 קבוצות בלוח", () => expect(market.setPieces).toHaveLength(20));
});

describe("קושי משחקים", () => {
  it("בית מול התקפה חלשה נוח להגנה, חוץ מול חזקה קשה", () => {
    const s = teamStrength(raw.bootstrap);
    expect(easeLevel(easeOf(s, 20, true).easeDef)).toBe("easy");
    expect(easeLevel(easeOf(s, 15, false).easeDef)).toBe("hard");
  });
});

describe("המלצות לפי מחזור", () => {
  it("המחזורים הבאים לפי הסדר, רק פנויים, הטוב ראשון בכל עמדה", () => {
    expect(market.byRound.map((r) => r.gw)).toEqual([19, 20, 21]);
    const owned = new Set(raw.ownership.element_status.filter((o) => o.owner !== null).map((o) => o.element));
    for (const r of market.byRound) {
      expect(r.free.length).toBeGreaterThan(0);
      expect(r.free.some((x) => owned.has(x.id))).toBe(false);
      for (const t of [1, 2, 3, 4]) { const s = r.free.filter((x) => x.type === t).map((x) => x.score); expect(s).toEqual([...s].sort((a, b) => b - a)); }
      expect(r.mine).toHaveLength(15);
    }
  });
  it("יריבה חלשה מעלה את הציון באותו מחזור", () => {
    const b = structuredClone(raw); const id = market.byRound[0]!.free[0]!.id;
    const team = b.bootstrap.elements.find((e) => e.id === id)!.team;
    const score = (home: boolean) => { b.bootstrap.fixtures = { 19: [home ? { id: 1, team_h: team, team_a: 20, kickoff_time: null } : { id: 1, team_h: 13, team_a: team, kickoff_time: null }] }; return buildMarket(b, 716077).byRound[0]!.free.find((x) => x.id === id)?.score ?? 0; };
    expect(score(true)).toBeGreaterThan(score(false));
  });
  it("לא מוציאים שחקן טוב בגלל שבוע אחד", () => {
    const rec = { id: 1, type: 3 as const, score: 5, overall: 3, pros: [], cons: [], later: false, leaving: false };
    expect(roundReplacement(rec, [{ id: 2, type: 3, score: 2, overall: 6 }], [])).toBeNull();
    expect(roundReplacement(rec, [{ id: 2, type: 3, score: 2, overall: 6 }, { id: 3, type: 3, score: 3, overall: 2 }], [])).toBe(3);
    expect(roundReplacement(rec, [{ id: 3, type: 3, score: 3, overall: 2 }], [3])).toBeNull();
  });
  it("יודע נגד מי אני בכל מחזור עד הסוף", () => {
    const now = raw.league.matches.find((m) => m.event === 19)!;
    const b = { ...raw, league: { ...raw.league, matches: [...raw.league.matches, { ...now, event: 38 }] } };
    const m = buildMarket(b, 716077);
    expect(m.calendar[0]).toMatchObject({ gw: 19 });
    expect(m.calendar.at(-1)).toEqual({ gw: 38, rivalId: m.calendar[0]!.rivalId });
    expect(m.byRound[0]!.rivalId).toBe(m.calendar[0]!.rivalId);
    expect(m.byRound[0]!.rivalId).not.toBeNull();
    expect(m.byRound[0]!.rival).toHaveLength(15);
  });
  it("מחזור רחוק: רק המשחקים שלו, בלי לשנות את הציון לטווח הקרוב", () => {
    const b = { ...raw, bootstrap: { ...raw.bootstrap, fixtures: { ...raw.bootstrap.fixtures, 30: raw.bootstrap.fixtures![19]! } } };
    const [far, ...rest] = buildMarket(b, 716077, { only: 30 }).byRound;
    expect(rest).toEqual([]);
    expect(far!.gw).toBe(30);
    expect(Object.values(far!.games).flat().every((u) => u.gw === 30)).toBe(true);
    expect(far!.mine.map((m) => m.overall)).toEqual(market.byRound[0]!.mine.map((m) => m.overall));
  });
  it("מי שנעול: בהמלצות עד שה-waiver רץ, ואחריו לא למחזור הזה ולא בהמלצות החמות", () => {
    const [before, after] = ["2026-12-31T18:29:00Z", "2026-12-31T18:31:00Z"] as const;
    // המלצה חמה שמופיעה גם בשני המחזורים הקרובים
    const open = buildMarket(raw, 716077, { now: before });
    const star = hotPicks(open, 716077, []).find((h) => open.byRound.slice(0, 2).every((r) => r.free.some((x) => x.id === h.rec.id)))!.rec.id;
    const b = structuredClone(raw);
    b.ownership.element_status.find((o) => o.element === star)!.status = "l";
    const at = (now: string) => { const m = buildMarket(b, 716077, { now }); return { m, hot: hotPicks(m, 716077, []), inRound: m.byRound.map((r) => r.free.find((x) => x.id === star)) }; };

    const early = at(before);
    expect(early.inRound[0]).toMatchObject({ later: false });
    expect(early.hot.some((h) => h.rec.id === star)).toBe(true);
    expect([...early.m.recommended, ...early.m.byRound.flatMap((r) => r.free)].some((r) => r.later)).toBe(false);

    const late = at(after);
    expect(late.inRound[0]).toBeUndefined();
    expect(late.inRound[1]).toMatchObject({ later: true });
    expect(late.m.recommended.find((r) => r.id === star)).toMatchObject({ later: true });
    expect(late.hot.some((h) => h.rec.later)).toBe(false);
    // המקום שלו לא נשאר ריק: נכנס הבא אחריו
    const locked = new Set(b.ownership.element_status.filter((o) => o.status === "l").map((o) => o.element));
    const ids = (m: typeof late.m) => m.byRound[0]!.free.map((r) => r.id);
    expect(ids(late.m).some((id) => locked.has(id))).toBe(false);
    expect(ids(late.m).some((id) => !ids(early.m).includes(id))).toBe(true);
  });
  it("מי שעלול לעזוב את הליגה: נשאר ברשימה עם אזהרה, ולא מוצע כחילוף", () => {
    const star = hotPicks(market, 716077, []).find((h) => market.byRound.some((r) => roundSwaps(r, []).swaps.some((s) => s.rec.id === h.rec.id)))!.rec.id;
    const at = (to: string, stage: Stage = "talks") => {
      const m = buildMarket(raw, 716077, { known: [{ dir: "move", name: "Star", find: "star", from: "IPS", to, stage, note: "", draft: "", source: { name: "", url: "" }, id: star, auto: null, at: "2027-01-02T16:05:00Z" }] });
      return { rec: m.recommended.find((r) => r.id === star), offered: [...hotPicks(m, 716077, []), ...m.byRound.flatMap((r) => roundSwaps(r, []).swaps)].some((s) => s.rec.id === star) };
    };
    expect(at("Fenerbahçe")).toMatchObject({ rec: { leaving: true, cons: expect.arrayContaining(["עלול לעזוב את הליגה"]) }, offered: false });
    expect(at("Fenerbahçe", "agreed")).toMatchObject({ rec: { leaving: true, cons: expect.arrayContaining(["עלול לעזוב את הליגה"]) }, offered: false });
    expect(at("Fenerbahçe", "official")).toMatchObject({ rec: { leaving: true, cons: expect.arrayContaining(["עוזב את הליגה"]) }, offered: false });
    expect(at("Fenerbahçe", "interest")).toMatchObject({ rec: { leaving: false }, offered: true });
    expect(at("EVE")).toMatchObject({ rec: { leaving: false, cons: expect.arrayContaining(["עלול לעבור קבוצה"]) }, offered: true });
    // מי שכבר עבר: FPL כבר מציג אותו בקבוצה החדשה, ואין ממה להזהיר
    const team = raw.bootstrap.teams.find((t) => t.id === raw.bootstrap.elements.find((e) => e.id === star)!.team)!.short_name;
    expect(at(team, "official")).toMatchObject({ rec: { leaving: false }, offered: true });
    expect(at(team, "official").rec!.cons.join()).not.toContain("קבוצה");
  });
  it("חילופים: רק מי שמחזק את ההרכב, כל שחקן פעם אחת, ולא על חשבון מי ששומרים", () => {
    for (const r of market.byRound) {
      const { swaps, squad } = roundSwaps(r, []);
      expect(squad).toHaveLength(15);
      expect(new Set(swaps.map((s) => s.out)).size).toBe(swaps.length);
      for (const s of swaps) { expect(s.gain).toBeGreaterThanOrEqual(0.3); expect(r.mine.find((m) => m.id === s.out)!.type).toBe(s.rec.type); }
      const kept = swaps.map((s) => s.out);
      expect(roundSwaps(r, kept).swaps.some((s) => kept.includes(s.out))).toBe(false);
      expect(roundSwaps(r, r.mine.map((m) => m.id)).swaps).toEqual([]);
    }
  });
  it("חיזוק דומה: מביאים את מי שטוב גם בהמשך, ומוותרים על מי שפחות", () => {
    const line = (type: 1 | 2 | 3 | 4, ids: number[], score: number) => ids.map((id) => ({ id, type, score, overall: 2 }));
    const mine = [...line(1, [1, 2], 3), ...line(2, [3, 4, 5, 6, 7], 3), ...line(3, [8, 9, 10, 11, 12], 3), ...line(4, [13, 14, 15], 3)];
    mine.find((m) => m.id === 12)!.overall = 1;
    const rec = (id: number, score: number, overall: number) => ({ id, type: 3 as const, score, overall, pros: [], cons: [], later: false, leaving: false });
    const plan = (free: ReturnType<typeof rec>[]) => roundSwaps({ ...market.byRound[0]!, mine, free }, [], 1).swaps.map((s) => [s.rec.id, s.out]);
    expect(plan([rec(90, 4.2, 2), rec(91, 4, 4)])).toEqual([[91, 12]]);
    expect(plan([rec(90, 5, 2), rec(91, 4, 4)])).toEqual([[90, 12]]);
    expect(plan([rec(90, 3.2, 9)])).toEqual([]);
  });
  it("חזרה מפציעה לפי תאריך, גם מעבר לשנה חדשה", () => {
    expect(isBack({ news: "Suspended until 5 Jan" }, "2027-01-05T19:30:00Z")).toBe(true);
    expect(isBack({ news: "Knee injury - Expected back 16 Jan" }, "2027-01-05T19:30:00Z")).toBe(false);
    expect(isBack({ news: "Knock - Expected back 28 Dec" }, "2027-01-02T15:00:00Z")).toBe(true);
    expect(isBack({ news: "Knee injury - Unknown return date" }, "2027-01-05T19:30:00Z")).toBe(false);
  });
});

describe("מעברים", () => {
  it("לכל מעבר יש מקור, ואין אותו קישור פעמיים באותו כרטיס", () => {
    for (const t of TRANSFERS) {
      const urls = sourcesOf(t).map((s) => s.url);
      expect(urls.every((u) => u.startsWith("https://")), t.name).toBe(true);
      expect(new Set(urls).size, t.name).toBe(urls.length);
    }
    expect(new Set(TRANSFERS.map((t) => t.name)).size).toBe(TRANSFERS.length);
  });

  const me = { id: 716077, news: (title: string, at: string, players: number[] = []): NewsItem => ({
    id: title, title, url: "https://a.com", source: "x", sourceId: "x", at,
    players: players.map((id) => ({ id, name: "", team: "MCI", type: 3 as const, ownerId: null })),
  }) };
  const now = Date.parse("2026-12-30T12:00:00Z");

  it("לכל מעבר מקור תקין, קבוצות עם סמל ושם אחד", () => {
    const teams = new Set(raw.bootstrap.teams.map((t) => t.short_name));
    for (const t of TRANSFERS) {
      expect(teams.has(t.dir === "in" ? t.to! : t.from)).toBe(true);
      expect(t.source.url).toMatch(/^https:\/\//);
      expect([t.from, t.to ?? t.from].every(hasCrest)).toBe(true);
      // FPL עוד לא מכיר מי שבא מבחוץ, אז התפקיד שלו נכתב ברשימה. בלעדיו הוא נופל מהסינון לפי עמדה.
      if (t.dir === "in") expect(t.type).toBeDefined();
    }
    expect(new Set(TRANSFERS.map((t) => t.name)).size).toBe(TRANSFERS.length);
  });
  it("קבוצות וסדר: הקרובים לסגירה קודם, ומי שנשאר בנפרד", () => {
    const sorted = [...TRANSFERS].sort(byStage);
    expect(sorted[0]!.stage).toBe("official");
    expect(sorted.at(-1)!.stage).toBe("stays");
    const quiet = TRANSFERS.filter((t) => groupOf(t) === "quiet").map((t) => t.name);
    expect(quiet).toEqual(expect.arrayContaining(["Ivan Toney", "Ronald Araújo", "Malo Gusto"]));
    expect(TRANSFERS.filter((t) => groupOf(t) === "in").every((t) => t.dir === "in")).toBe(true);
  });
  it("סינון לפי שלב: אושרו ושמועות תמיד, ואחריהם רק מה שיש ברשימה, מהקרוב לסגירה אל הרחוק", () => {
    const show = (...args: Parameters<typeof stageOptions>) => stageOptions(...args).map((o) => `${o.label} ${o.count ?? ""}`.trim());
    const list = (["talks", "stays", "official", "talks", "agreed"] as const).map((stage) => ({ stage }));
    expect(show(list, "all")).toEqual(["הכול", "אושרו 1", "שמועות 4", "סוכם 1", "במגעים 2", "כנראה נשאר 1"]);
    // מה שנבחר נשאר גם כשאין בו אף אחד
    expect(show([], "talks")).toEqual(["הכול", "אושרו 0", "שמועות 0", "במגעים 0"]);
    expect(show([], "rumours")).toEqual(["הכול", "אושרו 0", "שמועות 0"]);
  });
  it("כל מעבר הוא או אושר או שמועה, גם מה שסוכם, וכל שמועה נמצאת בשלב אחד", () => {
    const [all, official, rumours, ...stages] = stageOptions(TRANSFERS, "all").map((o) => TRANSFERS.filter((t) => inStage(t.stage, o.id)).length);
    expect([all, official! + rumours!, stages.reduce((a, b) => a + b, 0)]).toEqual([TRANSFERS.length, TRANSFERS.length, rumours]);
    expect([inStage("agreed", "rumours"), inStage("official", "rumours")]).toEqual([true, false]);
    // הקו המפריד בא פעם אחת, לפני השלב הראשון
    expect(stageOptions(TRANSFERS, "all").map((o) => !!o.apart).indexOf(true)).toBe(3);
    expect(stageOptions(TRANSFERS, "all").filter((o) => o.apart)).toHaveLength(1);
  });
  it("מקושר לשחקן הנכון ב-FPL", () => {
    expect(market.transferIds).toMatchObject({ "Malo Gusto": 144, "Eli Junior Kroupi": 78, "Lewis Hall": 449, "Cody Gakpo": 367, "Jean-Philippe Mateta": 223, Evanilson: 79, "Ronald Araújo": 580 });
  });
  it("לא מתבלבל בין שחקנים עם אותו שם משפחה, ומזהה גם אחרי מעבר בתוך הליגה", () => {
    expect(transferFor({ name: "Dewsbury-Hall", fullName: "Kiernan Dewsbury-Hall", team: "EVE" })).toBeUndefined();
    expect(transferFor({ name: "D.Fofana", fullName: "David Datro Fofana", team: "CHE" })).toBeUndefined();
    expect(transferFor({ name: "Carvalho", fullName: "Fábio Carvalho", team: "HUL" })?.from).toBe("BRE");
  });
  it("כותרות: חם מ-3 ב-3 ימים, ושם משפחה נפוץ לא נתפס לבד", () => {
    const camara = TRANSFERS.find((t) => t.name === "Lamine Camara")!;
    const items = [1, 2, 3].map((n) => me.news(`Lamine Camara talks ${n}`, `2026-12-${27 + n}T12:30:00Z`)).concat(me.news("Camara old", "2026-12-01T00:00:00Z"));
    expect(track(camara, null, items, now)).toMatchObject({ fresh: 3, hot: true });
    const scott = TRANSFERS.find((t) => t.name === "Alex Scott")!;
    expect(track(scott, null, [me.news("Scott Parker sacked", "2026-12-30T00:00:00Z")], now).headlines).toEqual([]);
  });
  it("רמז מהכותרת: סגירה, עצירה או כלום", () => {
    expect(readSignal("Here we go! Camara to Liverpool")).toBe("closing");
    expect(readSignal("Spurs complete £40m signing of Nusa")).toBe("closing");
    expect(readSignal("Leipzig rule out Nusa sale")).toBe("blocked");
    expect(readSignal("Don't rule out a Nusa sale")).toBeNull();
    expect(readSignal("Nusa move ruled out by Leipzig")).toBe("blocked");
    expect(readSignal("Medical booked but deal collapsed")).toBe("blocked");
    expect(readSignal("Liverpool interested in Camara")).toBeNull();
  });
  it("עולים בכותרות: רק מי שחוזר ועוד לא במעקב", () => {
    const items = [me.news("a", "2026-12-30T10:00:00Z", [399, 144]), me.news("b", "2026-12-29T10:00:00Z", [399, 144]), me.news("c", "2026-12-29T09:00:00Z", [5])];
    expect(trending(items, new Set([144]), now).map((t) => [t.player.id, t.count, t.latest.title])).toEqual([[399, 2, "a"]]);
  });
});

describe("עדכונים על הסגלים ותור ה-waiver", () => {
  const b = structuredClone(raw);
  const el = (id: number) => b.bootstrap.elements.find((e) => e.id === id)!;
  Object.assign(el(224), { status: "i", news: "Knee injury - Expected back 15 Jan", news_added: "2026-12-30T08:00:00Z" });
  Object.assign(el(641), { status: "u", news: "Has joined Ajax on loan for the rest of the season", news_added: "2026-12-30T09:00:00Z" });
  Object.assign(el(411), { status: "a", news: "", chance_of_playing_next_round: 100, news_added: "2026-12-30T07:00:00Z" });
  const m = buildMarket(b, 716077);
  const of = (id: number) => m.updates.filter((u) => u.playerId === id && u.kind !== "claim" && u.kind !== "transfer").map((u) => [u.kind, u.text]);

  it("פציעה, עזיבה וחזרה לכשירות, בעברית", () => {
    expect(of(224)).toEqual([["out", "פציעה בברך, צפוי לחזור ב-15.1"]]);
    expect(of(641)).toEqual([["left", "עבר בהשאלה ל-\u2068Ajax\u2069"]]);
    expect(of(411)).toEqual([["back", "FPL מסמן אותו שוב ככשיר"]]);
  });
  it("מי שלא משחק או בספק לפני הכול: שלי, של היריב הבא ואז השאר. בכל חלק החדש ראשון", () => {
    const hurt = m.updates.filter(isInjury);
    expect(m.updates.slice(0, hurt.length)).toEqual(hurt);
    const near = [716077, m.byRound[0]!.rivalId];
    const place = hurt.map((u) => (near.includes(u.ownerId) ? near.indexOf(u.ownerId) : 2));
    expect(place).toEqual([...place].sort());
    expect(new Set(place)).toEqual(new Set([0, 1, 2]));
    const newest = (list: { at: string | null }[]) => { const at = list.map((u) => u.at ?? ""); expect(at).toEqual([...at].sort().reverse()); };
    [0, 1, 2].forEach((n) => newest(hurt.filter((_, i) => place[i] === n)));
    newest(m.updates.slice(hurt.length));
    expect(m.updates.some((u) => u.kind === "claim" && u.ownerId === 716479)).toBe(true);
  });
  it("שבוע עם הרבה חילופים לא מוחק פצוע מהרשימה", () => {
    const busy = structuredClone(b);
    const claim = busy.transactions.find((t) => t.result === "a")!;
    busy.transactions.push(...Array.from({ length: 120 }, (_, i) => ({ ...claim, id: 900000 + i })));
    const list = buildMarket(busy, 716077).updates;
    expect(list).toHaveLength(80);
    expect(list.filter(isInjury)).toEqual(m.updates.filter(isInjury));
  });
  it("התור לפי FPL, ומי שנשאר בלי חלוצים מסומן", () => {
    expect(m.race.map((r) => r.pick)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(m.race[1]).toMatchObject({ entryId: 716077, needs: [4] });
    expect(m.race[1]!.out).toEqual(expect.arrayContaining([224, 641]));
  });
  it("המלצות חמות: בהתקפה יוצא הפצוע, כל אחת במקום שחקן אחר, ובלי מי ששמרתי", () => {
    const hot = hotPicks(m, 716077, [78]);
    expect([224, 641]).toContain(hot.find((h) => h.rec.type === 4)!.out);
    expect(hot.map((h) => h.gain)).toEqual(hot.map((h) => h.gain).sort((a, b) => b - a));
    expect(new Set(hot.map((h) => h.out)).size).toBe(hot.length);
    expect(hot.every((h) => h.gain > 0 && h.out !== 78)).toBe(true);
  });
});
