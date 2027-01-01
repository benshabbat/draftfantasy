import type { Pos } from "@/lib/types";
import { MINUTE } from "./time";

const TZ = "Asia/Jerusalem";
const time = new Intl.DateTimeFormat("he-IL", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
const clock = new Intl.DateTimeFormat("he-IL", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: TZ });
const day = new Intl.DateTimeFormat("he-IL", { weekday: "long", day: "numeric", month: "numeric", timeZone: TZ });
const key = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: TZ });

export const fmtTime = (iso: string) => time.format(new Date(iso));
export const fmtClock = (iso: string) => clock.format(new Date(iso));
export const fmtDay = (iso: string) => day.format(new Date(iso));
/** יום ושעה */
export const fmtWhen = (iso: string) => `${fmtDay(iso)}, ${fmtTime(iso)}`;
export const dayKey = (iso: string) => key.format(new Date(iso));

/** מספר עם שם העצם: "שער אחד" לאחד, "3 שערים" לכל השאר */
export const count = (n: number, one: string, many: string) => (n === 1 ? one : `${n} ${many}`);
/** כמה ספירות ברצף, בלי מה שהוא אפס: "2 שערים ובישול אחד" */
export const counts = (list: [n: number, one: string, many: string][], sep = ", ") => list.filter(([n]) => n > 0).map((x) => count(...x)).join(sep);
/** ספירה אחרי ב': "במחזור אחד", "ב-3 מחזורים" */
export const inCount = (n: number, one: string, many: string) => (n === 1 ? `ב${one}` : `ב-${n} ${many}`);
/** מספר עם פסיק לאלפים ומספר קבוע של ספרות אחרי הנקודה */
export const fmtNum = (n: number, digits = 0) => n.toLocaleString("en", { minimumFractionDigits: digits, maximumFractionDigits: digits });
/** יחידות זמן: אחת, הרבה, ולשעות ולימים יש בעברית צורה גם לשניים */
type Unit = readonly [one: string, many: string, two?: string];
const MINUTES: Unit = ["דקה", "דקות"], HOURS: Unit = ["שעה", "שעות", "שעתיים"], DAYS: Unit = ["יום", "ימים", "יומיים"];
const inWords = (n: number, [one, many, two]: Unit) => (n === 2 && two ? two : count(n, one, many));

export function fmtAgo(iso: string, now = Date.now()): string {
  const m = Math.max(0, Math.round((now - Date.parse(iso)) / MINUTE));
  if (m < 1) return "עכשיו";
  if (m < 60) return `לפני ${inWords(m, MINUTES)}`;
  const h = Math.round(m / 60);
  if (h < 24) return `לפני ${inWords(h, HOURS)}`;
  const d = Math.round(h / 24);
  return d === 1 ? "אתמול" : `לפני ${inWords(d, DAYS)}`;
}

/** חלק מהזמן שנשאר: המספר והיחידה בנפרד לשעון הגדול, ו-text לתוך משפט */
export interface Left { n: number; unit: string; text: string }

/** כמה זמן נשאר, בשתי היחידות הגדולות: ימים ושעות, או שעות ודקות. בשעה האחרונה רק דקות. null כשהמועד עבר. */
export function timeLeft(iso: string, now: number): [Left, Left?] | null {
  const m = Math.floor((Date.parse(iso) - now) / MINUTE);
  if (!(m >= 0)) return null;
  const h = Math.floor(m / 60);
  const part = (n: number, unit: Unit): Left => ({ n, unit: unit[n === 1 ? 0 : 1], text: inWords(n, unit) });
  if (h < 1) return [part(Math.max(1, m), MINUTES)];
  return h < 48 ? [part(h, HOURS), part(m % 60, MINUTES)] : [part(Math.floor(h / 24), DAYS), part(h % 24, HOURS)];
}

/** העמדות לפי הסדר על המגרש, והשמות ביחיד ובשורה */
export const LINES: readonly Pos[] = [1, 2, 3, 4];
export const POS_NAME = { 1: "שוער", 2: "מגן", 3: "קשר", 4: "חלוץ" } as const;
const LINE_NAME = { 1: "שוערים", 2: "הגנה", 3: "קישור", 4: "התקפה" } as const;
/** לבחירת עמדה, לפי שם השורה או לפי התפקיד. ההתקפה קודם, כי אותה מחפשים הכי הרבה. */
const posOptions = (names: Record<Pos, string>) => LINES.toReversed().map((id) => ({ id, label: names[id] }));
export const LINE_OPTIONS = posOptions(LINE_NAME);
export const POS_OPTIONS = posOptions(POS_NAME);

export const venue = (home: boolean) => (home ? "בית" : "חוץ");
export const venueAt = (home: boolean) => (home ? "בבית" : "בחוץ");
/** כמה משחק נוח לשחקן */
export const EASE_NAME = { easy: "נוח", mid: "בינוני", hard: "קשה" } as const;

export const XI_NAME = { start: "פותח", bench: "בספסל", out: "לא בסגל" } as const;

const STATUS_NAME: Record<string, string> = {
  d: "בספק", i: "פצוע", s: "מושעה", u: "לא בליגה", n: "לא יכול לשחק במשחק הקרוב",
};
export const statusName = (status: string) => STATUS_NAME[status] ?? "לא כשיר";

const STAT_NAME: Record<string, string> = {
  minutes: "דקות משחק", goals_scored: "שערים", assists: "בישולים", clean_sheets: "שער נקי", goals_conceded: "ספיגות", own_goals: "שער עצמי",
  penalties_saved: "עצירת פנדל", penalties_missed: "החמצת פנדל", yellow_cards: "כרטיס צהוב", red_cards: "כרטיס אדום", saves: "הצלות",
  bonus: "בונוס", defensive_contribution: "פעולות הגנה",
};
export const statName = (stat: string) => STAT_NAME[stat] ?? stat;

/** מספר עם סימן, במינוס אמיתי ולא במקף */
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");
