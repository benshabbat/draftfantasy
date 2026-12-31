import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { changeTitle } from "@/lib/league/changes";
import { compose } from "@/lib/league/compose";
import { demoBundle } from "@/lib/demo/demo";
import { pendingFor } from "@/lib/league/pending";
import { share } from "@/lib/share";
import { createLeagueStore } from "@/stores/league-store";
import { settingsStore } from "@/stores/settings-store";

const snap = (elapsed = 0) => compose(demoBundle(elapsed), { entryId: 716077, now: new Date(elapsed).toISOString(), demo: true });
const respond = (body: unknown, status = 200) => vi.stubGlobal("fetch", vi.fn(async () => Response.json(body, { status })));
const byName = (s: ReturnType<typeof snap>, n: string) => Object.values(s.players).find((p) => p.name === n)!;

describe("league store", () => {
  beforeEach(() => settingsStore.setState({ watch: [] }));
  afterEach(() => vi.unstubAllGlobals());

  it("שער חדש מעדכן תוצאה ומוסיף הודעות, שלי קודם", async () => {
    const store = createLeagueStore(snap());
    respond(snap(60_000));
    await store.getState().refresh();
    const s = store.getState();
    expect(s.data!.duels[0]!.a.score).toBe(19);
    expect(s.toasts.map(changeTitle)).toEqual(["שער: Cherki", "בישול: Haaland"]);
  });

  it("שחקן שלא השתנה שומר על אותה הפניה, אז הרכיב שלו לא מתרנדר", async () => {
    const store = createLeagueStore(snap());
    const before = store.getState().data!.players;
    respond(snap(60_000));
    await store.getState().refresh();
    const after = store.getState().data!.players;
    expect(after[346]).toBe(before[346]);
    expect(after[399]).not.toBe(before[399]);
  });

  it("בתקלה הנתונים האחרונים נשארים, וריענון מוצלח מנקה אותה", async () => {
    const store = createLeagueStore(snap());
    respond({}, 502);
    await store.getState().refresh();
    expect(store.getState()).toMatchObject({ error: true, refreshing: false });
    expect(store.getState().data).not.toBeNull();
    respond(snap());
    await store.getState().refresh();
    expect(store.getState().error).toBe(false);
  });

  it("בקשה שנתקעה לא עוצרת את העדכונים, והתשובה המאוחרת שלה לא דורסת חדשה", async () => {
    vi.useFakeTimers({ now: 0, toFake: ["Date"] });
    const store = createLeagueStore(snap());
    let late = (_: Response) => {};
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>((done) => { late = done; })));
    const stuck = store.getState().refresh();
    respond(snap(60_000));
    await store.getState().refresh();
    expect(fetch).not.toHaveBeenCalled();
    vi.setSystemTime(13_000);
    await store.getState().refresh();
    late(Response.json(snap()));
    await stuck;
    expect(store.getState().data!.duels[0]!.a.score).toBe(19);
    expect(store.getState()).toMatchObject({ error: false, refreshing: false });
    vi.useRealTimers();
  });

  it("שחקן פנוי מקפיץ הודעה רק אם הוא במעקב", async () => {
    const next = snap();
    next.players[401]!.goals = 2;
    respond(next);
    const quiet = createLeagueStore(snap());
    await quiet.getState().refresh();
    expect(quiet.getState().toasts).toHaveLength(0);
    settingsStore.getState().toggleWatch(401);
    const loud = createLeagueStore(snap());
    await loud.getState().refresh();
    expect(loud.getState().toasts.map(changeTitle)).toEqual(["שער: Marmoush"]);
  });
});

describe("מה שנטען לפי דרישה", () => {
  afterEach(() => vi.unstubAllGlobals());
  const extra = Object.values(snap().players).slice(0, 2);

  it("שחקנים שמגיעים עם מחזור נכנסים למאגר, בלי למחוק את מי שכבר שם", async () => {
    const store = createLeagueStore(snap());
    respond({ plan: { picks: [] }, players: extra.slice(0, 1) });
    await store.getState().loadPlan(20);
    respond({ recap: { players: 0 }, players: extra.slice(1) });
    await store.getState().loadRecap(18);
    expect(Object.keys(store.getState().pool!).map(Number).sort()).toEqual(extra.map((p) => p.id).sort());
    expect(store.getState()).toMatchObject({ plans: { 20: { picks: [] } }, recaps: { 18: { players: 0 } } });
  });

  it("תקלה שלא מוצגת בשום מקום לא מוחקת את מה שיש", async () => {
    const store = createLeagueStore(snap());
    respond({ 5: "ST" });
    await store.getState().loadSpots();
    respond({}, 502);
    await store.getState().loadSpots();
    await store.getState().loadTimelines();
    expect(store.getState()).toMatchObject({ spots: { 5: "ST" }, timelines: {}, pool: null });
  });

  it("תקלה בשוק מדליקה את הדגל, וטעינה מוצלחת מכבה אותו", async () => {
    const store = createLeagueStore(snap());
    respond({}, 502);
    await store.getState().loadMarket();
    expect(store.getState()).toMatchObject({ market: null, marketError: true });
    respond({ market: { picks: [] }, players: extra });
    await store.getState().loadMarket();
    expect(store.getState()).toMatchObject({ market: { picks: [] }, marketError: false });
  });
});

describe("share", () => {
  it("תוכן זהה מחזיר את אותו אובייקט", () => {
    const a = { x: [1, { y: 2 }], z: null };
    expect(share(a, structuredClone(a))).toBe(a);
  });
  it("מזהה הוספה והסרה", () => {
    expect(share({ a: 1, b: 2 } as object, { a: 1 })).toEqual({ a: 1 });
    expect(share([1, 2], [1, 2, 3])).toEqual([1, 2, 3]);
  });
});

describe("פירוט נקודות", () => {
  it("הפירוט מסתכם לניקוד של כל שחקן", () => {
    for (const p of Object.values(snap(60_000).players)) {
      expect([p.name, p.breakdown.reduce((n, l) => n + l.points, 0)]).toEqual([p.name, p.points]);
    }
  });
  it("Rúben בדקה 19 ב-0:0: שער נקי ו-60 דקות עוד לפניו", () => {
    expect(pendingFor(byName(snap(), "Rúben")).map((x) => [x.kind, x.points])).toEqual([["full", 1], ["cleanSheet", 4]]);
  });
  it("Van Hecke עם 6 פעולות הגנה, אחרי ספיגה", () => {
    const p = byName(snap(), "Van Hecke");
    expect(pendingFor(p).map((x) => x.kind)).toEqual(["full", "defence"]);
    expect(pendingFor({ ...p, defActions: 10 }).map((x) => x.kind)).toEqual(["full"]);
  });
  it("הוחלף אחרי 60 עם שער נקי: אין סיכון. עדיין על הדשא: יש", () => {
    const p = { ...byName(snap(), "Bogle"), minutes: 67, cleanSheet: 1, conceded: 0 };
    expect(pendingFor({ ...p, onPitch: false })).toEqual([]);
    expect(pendingFor({ ...p, onPitch: true }).map((x) => x.points)).toEqual([-4]);
  });
  it("אין מה לצפות ממי שלא שיחק או סיים", () => {
    expect(pendingFor(byName(snap(), "Maddison"))).toEqual([]);
    expect(pendingFor(byName(snap(), "Wirtz"))).toEqual([]);
  });
});
