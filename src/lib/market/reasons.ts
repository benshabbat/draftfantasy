/** למה שחקן פותח או יושב: קודם מה שפורסם עליו, ואז המספרים. וגם במה שחקן אחד עדיף על אחר. */
import { FPL_SOURCE } from "@/lib/config";
import { venueAt } from "@/lib/format";
import { RULES } from "@/lib/league/rules";
import { canPlay, whyOut } from "@/lib/player/availability";
import { per90, type Expected } from "@/lib/player/expected";
import { roleOf } from "@/lib/player/role";
import { DUTY_NAME } from "@/lib/player/set-pieces";
import { riskOf, sourcesOf, STAGE_NAME } from "@/lib/transfers/transfers";
import type { Case, Duty, LiveTransfer, Parts, Pos, RawElement, Reason, RecentGame, Starts, TeamNews, Upcoming } from "@/lib/types";

/** ממוצע נקודות בחודש האחרון שנחשב כושר גבוה */
export const HIGH_FORM = 4;

/**
 * הסיכוי לפתוח לפי מה שפורסם. usual: הסיכוי לפי המשחקים האחרונים.
 * גם הרכב שמתפרסם יום לפני המשחק טועה בשחקן או שניים. כשהדיווחים חלוקים, המשחקים האחרונים מכריעים חצי.
 */
export function withNews(starts: Starts | undefined, usual: number): number {
  if (starts === "yes") return Math.max(0.9, usual);
  if (starts === "no") return Math.min(0.15, usual);
  return starts === "doubt" ? (0.5 + usual) / 2 : usual;
}

/** מהסיכוי הזה ומעלה הוא צפוי לפתוח, ומתחת לשני הוא צפוי לשבת */
const LIKELY = 0.75, UNLIKELY = 0.4;
export function standing(start: number): { id: Starts; label: string } {
  if (start >= LIKELY) return { id: "yes", label: "צפוי לפתוח" };
  if (start >= UNLIKELY) return { id: "doubt", label: "לא בטוח שיפתח" };
  return { id: "no", label: start > 0 ? "כנראה לא יפתח" : "לא משחק" };
}

interface Facts {
  e: RawElement;
  /** המשחקים שלו במחזור, ומה צפוי ממנו בכל אחד */
  games: (Expected & { u: Upcoming })[];
  start: number;
  /** הקבוצה שהשאילה אותו, ולכן הוא לא משחק נגדה */
  parent: string | null;
  recent: RecentGame[] | null;
  duties: Duty[];
  told: TeamNews["players"][number] | undefined;
  transfer: LiveTransfer | undefined;
  /** שחקן ממוצע בעמדה שלו, ל-90 דקות */
  typical: ReturnType<typeof per90>;
}

export function caseOf(f: Facts): Case {
  const part = (k: keyof Parts) => f.games.reduce((n, g) => n + g.parts[k], 0);
  return {
    start: f.start, news: newsOf(f), numbers: numbersOf(f),
    parts: { attack: part("attack"), sheet: part("sheet"), saves: part("saves"), actions: part("actions"), bonus: part("bonus") },
  };
}

/** מה פורסם עליו: FPL, ההרכבים הצפויים והמעברים */
function newsOf({ e, games, parent, told, transfer }: Facts): Case["news"] {
  const out: Case["news"] = [];
  if (e.status !== "a") out.push({ text: whyOut(e), tone: "con", sources: [FPL_SOURCE] });
  if (parent && games.some((g) => g.u.opponent === parent)) out.push({ text: `מושאל מ-${parent}, אז לא משחק נגדה`, tone: "con" });
  if (told && canPlay(e.status)) out.push({ text: told.text, tone: told.starts === "no" ? "con" : told.starts === "yes" ? "pro" : "plain", sources: told.sources });
  if (transfer) out.push({ text: `${riskOf(transfer)}: ${STAGE_NAME[transfer.stage]}`, tone: "plain", sources: sourcesOf(transfer) });
  return out;
}

/** כל כך הרבה מעל הממוצע זה יתרון, וכל כך הרבה מתחתיו זה חיסרון */
const toneOf = (ratio: number, high: number, low: number): Reason["tone"] => (ratio >= high ? "pro" : ratio <= low ? "con" : "plain");
/** עם פחות דקות מזה המספרים למשחק, כלומר ל-90 דקות, עוד לא אומרים כלום */
const ENOUGH = 270;
const ROLE_TONE: Partial<Record<string, Reason["tone"]>> = { regular: "pro", rotation: "plain" };

/** הסטטיסטיקה שנכנסת לחישוב: היריבה, כמה הוא משחק, ומה הוא עושה כשהוא משחק */
function numbersOf({ e, games, parent, recent, duties, typical }: Facts): Reason[] {
  const out: Reason[] = [];
  const add = (text: string, tone: Reason["tone"] = "plain") => out.push({ text, tone });
  const pos = e.element_type as Pos;
  const back = pos <= 2;
  if (!games.length) add("אין לו משחק במחזור", "con");
  if (games.length > 1) add(`${games.length} משחקים במחזור`, "pro");
  for (const { u, rival, open, danger, shutout } of games.filter((g) => g.u.opponent !== parent)) {
    add(`${venueAt(u.home)} מול ${u.opponent}, ${back ? `שמייצרת ${rival.made.toFixed(1)}` : `שנותנת ${rival.given.toFixed(1)}`} xG`, toneOf(back ? 1 / danger : open, 1.1, 0.9));
    if (back) add(`${Math.round(shutout * 100)}% לשער נקי`, toneOf(shutout, 0.3, 0.18));
  }
  const role = roleOf({ recent });
  if (role) add(role.detail, ROLE_TONE[role.id] ?? "con");

  const minutes = e.minutes ?? 0;
  if (minutes < ENOUGH) add(minutes ? `רק ${minutes} דקות העונה` : "עוד לא שיחק העונה", "con");
  else {
    const own = per90(e);
    const need = RULES.defActions[pos];
    const chances = toneOf((own.xg + own.xa) / Math.max(1e-9, typical.xg + typical.xa), 1.25, 0.75);
    if (pos === 1) add(`${own.saves.toFixed(1)} הצלות למשחק`, toneOf(own.saves / Math.max(1e-9, typical.saves), 1.25, 0.75));
    else if (!back || chances === "pro") add(`${own.xg.toFixed(2)} xG ו-${own.xa.toFixed(2)} xA למשחק`, chances);
    if (need && own.actions >= need * (back ? 0 : 0.7)) add(`${own.actions.toFixed(1)} פעולות הגנה למשחק, צריך ${need}`, toneOf(own.actions / need, 0.9, 0.6));
  }
  const takes = duties.filter((d) => d.acting).map((d) => DUTY_NAME[d.kind]);
  if (takes.length && canPlay(e.status)) add(`בועט ${takes.join(", ")}`, "pro");
  return out;
}

const BETTER: Record<keyof Parts, string> = { attack: "יותר מצבים", sheet: "סיכוי טוב יותר לשער נקי", saves: "יותר הצלות", actions: "יותר פעולות הגנה", bonus: "יותר בונוס" };
/** מול שוער או מגן שצפוי להפסיד נקודות על ספיגות, גם קשר וחלוץ עדיפים, בלי קשר לשער נקי */
const SAFER = "פחות סיכון מספיגות", CLEAN = 0.5;
/** הבדל קטן מזה, בנקודות, לא שווה משפט */
const WORTH_SAYING = 0.12;

/** במה הראשון עדיף על השני, עד שני דברים, החשוב ראשון. הסיכוי לפתוח נשקל מול כל הנקודות שתלויות בו. */
export function betterAt(a: Case, b: Case): string[] {
  const keys = Object.keys(BETTER) as (keyof Parts)[];
  const ifStarts = (c: Case) => keys.reduce((n, k) => n + c.parts[k], 1);
  const both = (a.start + b.start) / 2;
  return [
    { text: "סיכוי גבוה יותר לפתוח", worth: (a.start - b.start) * ((ifStarts(a) + ifStarts(b)) / 2) },
    ...keys.map((k) => ({ text: k === "sheet" && b.parts.sheet < 0 && a.parts.sheet < CLEAN ? SAFER : BETTER[k], worth: (a.parts[k] - b.parts[k]) * both })),
  ].filter((x) => x.worth >= WORTH_SAYING).sort((x, y) => y.worth - x.worth).slice(0, 2).map((x) => x.text);
}
