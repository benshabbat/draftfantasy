import { describe, expect, it } from "vitest";
import { compose } from "@/lib/league/compose";
import { espnTeam } from "@/lib/crests";
import { demoBundle, demoTimelines } from "@/lib/demo/demo";
import { eventPoints, extraAssists, findPlayer, howScored, readTimeline, type RawKeyEvent } from "@/lib/match/timeline";

const raw = demoBundle(0);
const code = new Map(raw.bootstrap.teams.map((t) => [t.id, espnTeam(t.short_name)]));
const name = (id: number | null | undefined) => raw.bootstrap.elements.find((e) => e.id === id)?.web_name;
const ev = (type: string, clock: string, team: string, text: string, ...names: string[]): RawKeyEvent =>
  ({ id: `${type}${clock}`, type: { type }, text, clock: { value: parseInt(clock) * 60, displayValue: `${clock}'` }, team: { id: team }, participants: names.map((displayName) => ({ athlete: { displayName } })) });
const hull = raw.live.fixtures.find((f) => f.id === 176)!;
const read = (...e: RawKeyEvent[]) => readTimeline(e, hull, raw.bootstrap.elements, (t) => code.get(t));

describe("איך נכבש השער, בעברית", () => {
  it.each([
    ["Goal! A 0, B 3. X (B) header from the centre of the box to the top left corner. Assisted by Y with a cross following a corner.", "goal---header", "בנגיחה ממרכז הרחבה אחרי קרן"],
    ["Goal! A 0, B 1. X (B) converts the penalty with a right footed shot to the high centre of the goal.", "penalty---scored", "מהנקודה הלבנה ברגל ימין"],
    ["Goal! A 0, B 4. X (B) right footed shot from outside the box to the top right corner. Assisted by Y.", "goal", "בבעיטה ברגל ימין מחוץ לרחבה"],
    ["Goal! A 1, B 0. X (A) from a free kick with a left footed shot to the top right corner.", "goal---free-kick", "בבעיטה חופשית ישירה ברגל שמאל"],
    ["Goal! A 1, B 1. X (B) right footed shot from very close range to the high centre of the goal. Assisted by Y following a set piece situation.", "goal---volley", "בוולה ברגל ימין מקרוב מאוד אחרי כדור נייח"],
    ["Goal! A 1, B 3. X (A) right footed shot from the centre of the box to the centre of the goal. Assisted by Y following a fast break.Goal awarded following VAR Review.", "goal", "בבעיטה ברגל ימין ממרכז הרחבה בהתקפה מתפרצת, אושר אחרי VAR"],
    ["Goal! A 1, B 0. X (A) left footed shot from a difficult angle and long range on the left to the bottom right corner.", "goal", "בבעיטה ברגל שמאל מזווית קשה"],
  ])("%s", (text, type, want) => expect(howScored(text, type)).toBe(want));
});

describe("אירועי המשחק", () => {
  it("המשחק האמיתי הול נגד לידס: דקות, מבשלים, תוצאה אחרי כל שער וחילופים", () => {
    const t = demoTimelines(raw)[176]!;
    expect(t.filter((e) => e.score).map((e) => [e.minute, name(e.who.id), name(e.other?.id), e.score])).toEqual([
      ["5", "Calvert-Lewin", undefined, [0, 1]], ["37", "Justin", undefined, [0, 2]], ["40", "Elvedi", "Longstaff", [0, 3]],
    ]);
    expect(t.at(-1)).toMatchObject({ kind: "sub", side: "h", minute: "45", other: { id: 641 } });
    expect(t.find((e) => e.minute === "40")).toMatchObject({ how: "בנגיחה ממרכז הרחבה אחרי קרן", otherHow: "בהרמה" });
  });
  it("שמות שנכתבים אחרת, ורק בתוך הקבוצה", () => {
    const squad = (team: string) => raw.bootstrap.elements.filter((e) => e.team === raw.bootstrap.teams.find((t) => t.short_name === team)!.id);
    expect(name(findPlayer("Ferdi Kadioglu", squad("BHA")))).toBe("F.Kadıoğlu");
    expect(name(findPlayer("Rayan Cherki", squad("MCI")))).toBe("Cherki");
    expect(findPlayer("Rayan Cherki", squad("HUL"))).toBeNull();
    expect(findPlayer("Smith", [{ id: 1, web_name: "Smith", first_name: "A", second_name: "Smith" }, { id: 2, web_name: "E.Smith", first_name: "B", second_name: "Smith" }])).toBeNull();
  });
  it("שער עצמי נרשם לקבוצה שהרוויחה, והשחקן מהשנייה", () => {
    const [e] = read(ev("own-goal", "28", "306", "Own Goal by James Justin, Leeds United. Hull City 1, Leeds United 0.", "James Justin"));
    expect(e).toMatchObject({ kind: "own", side: "h", score: [1, 0], how: null });
    expect(name(e!.who.id)).toBe("Justin");
  });
  it("פנדל שנעצר, צהוב שני, ואירועים בלי שחקן לא נכנסים", () => {
    const list = read(
      ev("start-delay", "10", "357", "Delay in match because of an injury"),
      ev("penalty---saved", "30", "357", "Penalty saved. Dominic Calvert-Lewin (Leeds United) right footed shot saved in the bottom right corner by Someone Else (Hull City).", "Dominic Calvert-Lewin"),
      ev("red-card", "60", "357", "Second yellow card to James Justin (Leeds United) for a bad foul.", "James Justin"),
    );
    expect(list.map((e) => e.kind)).toEqual(["penMissed", "secondYellow"]);
    expect(list[0]!.other).toEqual({ id: null, name: "Someone Else" });
  });
  it("נקודות לפי חוקי הדראפט", () => {
    expect([eventPoints("goal", "who", 2), eventPoints("goal", "who", 4), eventPoints("goal", "other", 3)]).toEqual([6, 4, 3]);
    expect(eventPoints("yellow", "who", 3) + eventPoints("secondYellow", "who", 3)).toBe(-3);
    expect(eventPoints("sub", "other", 3)).toBe(0);
  });
  it("בישול שרק FPL נותן, כמו סחיטת פנדל", () => {
    const t = demoTimelines(raw)[176]!;
    const p = compose(raw, { entryId: 716077, now: "2026-12-29T20:36:00Z", extra: [339] }).players;
    expect(extraAssists(t, [{ id: 339, assists: 1 }])).toEqual([]);
    expect(extraAssists(t, [{ id: p[339]!.id, assists: 2 }, { id: 400, assists: 1 }])).toEqual([339, 400]);
  });
});
