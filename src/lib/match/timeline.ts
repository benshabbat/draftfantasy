/** מהטקסט של ESPN לאירועים בעברית: מתי, איך, מי בישל ומי יצא. פונקציות טהורות. */
import { RULES } from "@/lib/league/rules";
import { fold } from "@/lib/text";
import { MINUTE } from "@/lib/time";
import type { PlayerLive, Pos, RawElement, RawFixture, TimelineEvent, TimelineKind, TimelineWho, VarCall } from "@/lib/types";
import type { EspnId } from "./espn-teams";

export interface RawKeyEvent {
  id: string;
  type: { type: string };
  text: string;
  clock: { value: number; displayValue: string };
  team?: { id: string };
  wallclock?: string;
  participants?: { athlete: { displayName: string } }[];
}

const wordsOf = (s: string) => fold(s).split(/[^a-z]+/).filter((w) => w.length > 1);

/** ESPN כותבים שם מלא, ולפעמים אחרת מ-FPL. מחפשים רק בתוך הקבוצה, ולוקחים את מי שהכי הרבה מילים בשמו מתאימות. */
export function findPlayer(name: string, squad: Pick<RawElement, "id" | "web_name" | "first_name" | "second_name">[]): number | null {
  const words = [...new Set(wordsOf(name))];
  const ranked = squad.map((e) => {
    const own = new Set(wordsOf(`${e.first_name} ${e.second_name} ${e.web_name}`));
    return { id: e.id, score: words.filter((w) => own.has(w)).length + (own.has(words.at(-1) ?? "") ? 0.5 : 0) };
  }).sort((a, b) => b.score - a.score);
  const [best, next] = ranked;
  return best && best.score >= 1 && best.score !== next?.score ? best.id : null;
}

const FROM: [RegExp, string][] = [
  [/difficult angle/, "מזווית קשה"],
  [/outside the box|yards|long range/, "מחוץ לרחבה"],
  [/very close range/, "מקרוב מאוד"],
  [/right side of the six yard box/, "מצד ימין של רחבת השוער"],
  [/left side of the six yard box/, "מצד שמאל של רחבת השוער"],
  [/right side of the box/, "מצד ימין של הרחבה"],
  [/left side of the box/, "מצד שמאל של הרחבה"],
  [/centre of the box/, "ממרכז הרחבה"],
];
const AFTER: [RegExp, string][] = [
  [/following a corner/, "אחרי קרן"], [/following a fast break/, "בהתקפה מתפרצת"], [/following a set piece/, "אחרי כדור נייח"],
];
const PASS: [RegExp, string][] = [[/with a cross/, "בהרמה"], [/through ball/, "בכדור עומק"], [/headed pass/, "בנגיחה"]];
const first = (list: [RegExp, string][], text: string) => list.find(([re]) => re.test(text))?.[1] ?? null;

/** איך השער נכבש */
export function howScored(text: string, type: string): string | null {
  const shot = text.split("Assisted by")[0]!;
  const foot = /right footed/.test(shot) ? "ברגל ימין" : /left footed/.test(shot) ? "ברגל שמאל" : null;
  const direct = /from a free kick/.test(shot);
  const body = direct ? "בבעיטה חופשית ישירה" : type.includes("penalty") ? "מהנקודה הלבנה" : / header /.test(shot) ? "בנגיחה" : type.includes("volley") ? "בוולה" : foot && "בבעיטה";
  const parts = [body, foot, direct ? null : first(FROM, shot), first(AFTER, text), /VAR/.test(text) && "אושר אחרי VAR"];
  return parts.filter(Boolean).join(" ").replace(/ אושר/, ", אושר") || null;
}

const kindOf = (type: string, text: string): TimelineKind | null =>
  type.startsWith("var-") ? "var" : type === "own-goal" ? "own" : type === "penalty---scored" ? "penalty" : type === "penalty-given" ? "penGiven" : type.startsWith("penalty---") ? "penMissed" : type.startsWith("goal") ? "goal"
    : type === "yellow-card" ? "yellow" : type === "red-card" ? (/^second yellow/i.test(text) ? "secondYellow" : "red") : type === "substitution" ? "sub" : null;

export const isGoal = (k: TimelineKind) => k === "goal" || k === "penalty" || k === "own";

export function readTimeline(events: RawKeyEvent[], f: Pick<RawFixture, "team_h" | "team_a" | "kickoff_time">, elements: RawElement[], espnId: EspnId): TimelineEvent[] {
  const squads = { h: elements.filter((e) => e.team === f.team_h), a: elements.filter((e) => e.team === f.team_a) };
  const score: [number, number] = [0, 0];
  return events.flatMap((e): TimelineEvent[] => {
    const kind = kindOf(e.type.type, e.text);
    const names = e.participants?.map((p) => p.athlete.displayName) ?? [];
    if (!kind || !names[0]) return [];
    const side = Number(e.team?.id) === espnId(f.team_h) ? "h" : "a";
    const opposite = side === "h" ? "a" : "h";
    const who = (name: string, team: "h" | "a"): TimelineWho => ({ id: findPlayer(name, squads[team]), name });
    // שער עצמי נרשם לקבוצה שהרוויחה, והשחקן מהקבוצה השנייה. בפנדל שנעצר השוער מוזכר רק בטקסט.
    const keeper = kind === "penMissed" ? e.text.match(/ by ([^(]+) \(/)?.[1] : undefined;
    const goal = isGoal(kind);
    if (goal) score[side === "h" ? 0 : 1]++;
    const min = e.clock.value / 60;
    return [{
      id: e.id, kind, side, minute: e.clock.displayValue.replaceAll("'", ""),
      at: e.wallclock ?? new Date(Date.parse(f.kickoff_time) + (min + (min > 45 ? 16 : 0)) * MINUTE).toISOString(),
      who: who(names[0], kind === "own" ? opposite : side),
      other: keeper ? who(keeper, opposite) : names[1] ? who(names[1], kind === "penGiven" ? opposite : side) : null,
      how: goal && kind !== "own" ? howScored(e.text, e.type.type) : kind === "penGiven" ? [/handball/.test(e.text) && "בנגיעת יד", /VAR/.test(e.text) && "אחרי בדיקת VAR"].filter(Boolean).join(", ") || null : kind === "own" && /VAR/.test(e.text) ? "אושר אחרי VAR" : null,
      otherHow: kind === "goal" && names[1] ? first(PASS, e.text.split("Assisted by")[1] ?? "") : null,
      score: goal ? [...score] : null,
      ...(kind === "var" && { call: e.type.type.slice("var-".length) as VarCall }),
    }];
  });
}

/** כמה נקודות האירוע שווה לשחקן, לפי חוקי הדראפט. צהוב שני: 3- בסך הכול, ואחד כבר ירד בראשון. */
export function eventPoints(kind: TimelineKind, role: "who" | "other", type: Pos): number {
  if (role === "other") return kind === "goal" ? RULES.assist : kind === "penMissed" ? RULES.penSaved : 0;
  return { goal: RULES.goal[type], penalty: RULES.goal[type], own: RULES.ownGoal, penMissed: RULES.penMissed, penGiven: 0, yellow: RULES.yellow, red: RULES.red, secondYellow: RULES.red - RULES.yellow, sub: 0, var: 0 }[kind];
}

/** FPL נותן בישול גם על סחיטת פנדל, ריבאונד או שער עצמי. אלה הבישולים ש-ESPN לא סופר. */
export function extraAssists(events: TimelineEvent[], players: Pick<PlayerLive, "id" | "assists">[]): number[] {
  return players.filter((p) => p.assists > events.filter((e) => e.kind === "goal" && e.other?.id === p.id).length).map((p) => p.id);
}
