/** מי גרם לכל פנדל ומי סחט אותו, ומה ה-VAR החליט. ESPN כותבים את זה רק בתיאור המילולי של המשחק. פונקציות טהורות. */
import { fold } from "@/lib/text";
import type { VarCall } from "@/lib/types";
import type { RawKeyEvent } from "./timeline";

export interface RawCommentary {
  sequence?: number;
  text?: string;
  time?: { value?: number; displayValue?: string };
  play?: { id?: string; type?: { type: string }; team?: { displayName?: string }; wallclock?: string; participants?: { athlete: { displayName: string } }[] };
}

const CONCEDED = /^Penalty conceded by (.+?) \(([^)]+)\) (after a foul|with a handball)/;
const DRAWN = /^Penalty (.+?)\. (.+?) draws a foul/;
/** שתי השורות של אותו פנדל, הגורם והסוחט, מגיעות יחד ובכל סדר */
const TOGETHER_SEC = 60;
/** תוך כמה זמן VAR מבטל פנדל שנפסק */
const REVIEW_SEC = 6 * 60;

/** "Bournemouth" בטקסט הוא "AFC Bournemouth" בנתונים, ו-and הוא לפעמים & */
const plain = (s: string) => fold(s).replace(/&/g, "and").replace(/[^a-z]/g, "");
const sameTeam = (a: string, b: string) => plain(a).includes(plain(b)) || plain(b).includes(plain(a));

interface Award { at: RawCommentary; by: string | null; team: string; won: string | null; hand: boolean; review: boolean; taken: boolean }
interface Call { at: RawCommentary; call: VarCall; who: string; team: string }

const CALLS: [RegExp, VarCall][] = [
  [/^No Goal/, "noGoal"], [/^No Penalty/, "noPenalty"], [/^No Red Card/, "noRed"], [/^Red Card/, "red"], [/^Card upgraded/, "upgraded"],
];

/** מוסיף לאירועים את הפנדלים שנפסקו ואת החלטות ה-VAR, כל אחד במקום שלו לפי סדר התיאורים. בפנדל, הקבוצה היא זו שגרמה לו. */
export function withDecisions(events: RawKeyEvent[], commentary: RawCommentary[], teams: { id: string; displayName: string }[]): RawKeyEvent[] {
  const awards: Award[] = [];
  const calls: Call[] = [];
  const clock = (c: RawCommentary) => c.time?.value ?? 0;
  const near = (c: RawCommentary, last: { at: RawCommentary } | undefined, sec: number) => last !== undefined && clock(c) - clock(last.at) <= sec;
  for (const c of commentary) {
    const text = c.text ?? "";
    const last = awards.at(-1);
    const who = c.play?.participants?.[0]?.athlete.displayName;
    const team = c.play?.team?.displayName ?? "";
    const conceded = CONCEDED.exec(text), drawn = DRAWN.exec(text);
    const add = (call: VarCall) => { if (who) calls.push({ at: c, call, who, team }); };
    if (conceded) {
      const found = { by: conceded[1]!, team: conceded[2]!, hand: conceded[3] === "with a handball" };
      if (last && last.by === null && near(c, last, TOGETHER_SEC)) Object.assign(last, found);
      else awards.push({ at: c, won: null, review: false, taken: false, ...found });
    } else if (drawn) {
      if (last && last.won === null && !last.hand && near(c, last, TOGETHER_SEC)) last.won = drawn[2]!;
      else awards.push({ at: c, by: null, team: "", won: drawn[2]!, hand: false, review: false, taken: false });
    } else if (c.play?.type?.type.startsWith("penalty---")) {
      if (last) last.taken = true;
    } else if (text.startsWith("GOAL OVERTURNED BY VAR")) {
      add("noGoal");
    } else if (text.startsWith("VAR Decision: ")) {
      const decision = text.slice("VAR Decision: ".length);
      const open = last && !last.taken && near(c, last, REVIEW_SEC);
      // אישור של שער כבר כתוב בשורה של השער, ופסיקת פנדל בשורה של הפנדל
      if (/^Goal /.test(decision)) continue;
      if (/^Penalty /.test(decision)) { if (open) last.review = true; continue; }
      const call = CALLS.find(([re]) => re.test(decision))?.[1] ?? "other";
      if (call === "noPenalty" && open) { awards.pop(); add("penaltyOff"); continue; }
      // שער שנפסל מופיע פעמיים: כשנפסל וכשההחלטה הוכרזה
      const before = calls.at(-1);
      if (call === "noGoal" && before?.call === "noGoal" && before.who === who && near(c, before, REVIEW_SEC)) continue;
      add(call);
    }
  }
  const order = new Map(commentary.flatMap((c) => (c.play?.id && c.sequence !== undefined ? [[c.play.id, c.sequence] as const] : [])));
  const out = [...events];
  const insert = (at: RawCommentary, type: string, text: string, side: string, names: (string | null)[]) => {
    const team = teams.find((t) => side && sameTeam(t.displayName, side));
    if (!team || !names[0]) return;
    const seq = at.sequence ?? 0;
    const next = out.findIndex((e) => (order.get(e.id) ?? -1) > seq);
    const id = `said${seq}`;
    order.set(id, seq);
    out.splice(next < 0 ? out.length : next, 0, {
      id, type: { type }, text, team: { id: team.id },
      clock: { value: clock(at), displayValue: at.time?.displayValue ?? "" },
      participants: names.flatMap((displayName) => (displayName ? [{ athlete: { displayName } }] : [])),
      ...(at.play?.wallclock && { wallclock: at.play.wallclock }),
    });
  };
  for (const a of awards) insert(a.at, "penalty-given", [a.hand && "handball", a.review && "VAR"].filter(Boolean).join(" "), a.team, [a.by, a.won]);
  for (const v of calls) insert(v.at, `var-${v.call}`, "", v.team, [v.who]);
  return out;
}
