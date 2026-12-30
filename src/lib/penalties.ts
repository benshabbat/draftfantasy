/** מי גרם לכל פנדל ומי סחט אותו. ESPN כותבים את זה רק בתיאור המילולי של המשחק. פונקציות טהורות. */
import { fold } from "./text";
import type { RawKeyEvent } from "./timeline";

export interface RawCommentary {
  sequence?: number;
  text?: string;
  time?: { value?: number; displayValue?: string };
  play?: { id?: string; wallclock?: string; participants?: { athlete: { displayName: string } }[] };
}

const CONCEDED = /^Penalty conceded by (.+?) \(([^)]+)\) (after a foul|with a handball)/;
const DRAWN = /^Penalty (.+?)\. (.+?) draws a foul/;
const CANCELLED = /^VAR Decision: No Penalty/;
/** שתי השורות של אותו פנדל, הגורם והסוחט, מגיעות יחד ובכל סדר */
const TOGETHER_SEC = 60;
/** תוך כמה זמן VAR מבטל פנדל שנפסק */
const REVIEW_SEC = 6 * 60;

/** "Bournemouth" בטקסט הוא "AFC Bournemouth" בנתונים, ו-and הוא לפעמים & */
const plain = (s: string) => fold(s).replace(/&/g, "and").replace(/[^a-z]/g, "");
const sameTeam = (a: string, b: string) => plain(a).includes(plain(b)) || plain(b).includes(plain(a));

interface Award { at: RawCommentary; by: string | null; team: string; won: string | null; hand: boolean }

/** מוסיף לאירועים את הפנדלים שנפסקו, כל אחד במקום שלו לפי סדר התיאורים. הקבוצה של האירוע היא זו שגרמה לפנדל. */
export function withPenalties(events: RawKeyEvent[], commentary: RawCommentary[], teams: { id: string; displayName: string }[]): RawKeyEvent[] {
  const awards: Award[] = [];
  const clock = (c: RawCommentary) => c.time?.value ?? 0;
  for (const c of commentary) {
    const text = c.text ?? "";
    const last = awards.at(-1);
    const near = (sec: number) => last !== undefined && clock(c) - clock(last.at) <= sec;
    const conceded = CONCEDED.exec(text), drawn = DRAWN.exec(text);
    if (conceded) {
      const found = { by: conceded[1]!, team: conceded[2]!, hand: conceded[3] === "with a handball" };
      if (last && last.by === null && near(TOGETHER_SEC)) Object.assign(last, found);
      else awards.push({ at: c, won: null, ...found });
    } else if (drawn) {
      if (last && last.won === null && !last.hand && near(TOGETHER_SEC)) last.won = drawn[2]!;
      else awards.push({ at: c, by: null, team: "", won: drawn[2]!, hand: false });
    } else if (CANCELLED.test(text) && near(REVIEW_SEC)) awards.pop();
  }
  const order = new Map(commentary.flatMap((c) => (c.play?.id && c.sequence !== undefined ? [[c.play.id, c.sequence] as const] : [])));
  const out = [...events];
  for (const a of awards) {
    const team = teams.find((t) => a.team && sameTeam(t.displayName, a.team));
    if (!a.by || !team) continue;
    const seq = a.at.sequence ?? 0;
    const next = out.findIndex((e) => (order.get(e.id) ?? -1) > seq);
    const event: RawKeyEvent = {
      id: `pen${seq}`, type: { type: "penalty-given" }, text: a.hand ? "handball" : "foul", team: { id: team.id },
      clock: { value: clock(a.at), displayValue: a.at.time?.displayValue ?? "" },
      participants: [a.by, a.won].flatMap((displayName) => (displayName ? [{ athlete: { displayName } }] : [])),
      ...(a.at.play?.wallclock && { wallclock: a.at.play.wallclock }),
    };
    out.splice(next < 0 ? out.length : next, 0, event);
  }
  return out;
}
