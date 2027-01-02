import { fold } from "@/lib/text";
import { DAY, newestFirst } from "@/lib/time";
import type { LiveTransfer, NewsItem, Signing, Source, Stage, Transfer } from "@/lib/types";
import { isPremier, readMove } from "./headlines";
import { LOANS, TRANSFERS } from "./january";

/** מהקרוב ביותר לסגירה אל הרחוק. מכאן השם של כל שלב והסדר ברשימה ובסינון. */
export const STAGE_NAME: Record<Stage, string> = {
  official: "אושר", agreed: "סוכם", talks: "במגעים", wants_out: "רוצה לעזוב", for_sale: "למכירה",
  interest: "עניין", unlikely: "פחות סביר", stays: "כנראה נשאר",
};
const ORDER = Object.keys(STAGE_NAME) as Stage[];
export const byStage = (a: Transfer, b: Transfer) => ORDER.indexOf(a.stage) - ORDER.indexOf(b.stage);

/** rumours: כל מה שעוד לא אושר, גם מה שדווח שסוכם */
export type StageFilter = Stage | "all" | "rumours";
export const inStage = (s: Stage, pick: StageFilter) => pick === "all" || (pick === "rumours" ? s !== "official" : s === pick);

/** אושרו ושמועות תמיד, ואחריהם השלבים שיש ברשימה, עם כמה יש בכל אחד. מה שנבחר נשאר גם כשהתרוקן, כדי שהסינון לא יתחלף מעצמו. */
export function stageOptions(list: Pick<Transfer, "stage">[], picked: StageFilter): { id: StageFilter; label: string; count?: number; apart?: boolean }[] {
  const count = (id: StageFilter) => list.filter((t) => inStage(t.stage, id)).length;
  return [
    { id: "all", label: "הכול" },
    { id: "official", label: "אושרו", count: count("official") },
    { id: "rumours", label: "שמועות", count: count("rumours") },
    ...ORDER.filter((s) => s !== "official" && (s === picked || count(s) > 0)).map((s, i) => ({ id: s, label: STAGE_NAME[s], count: count(s), apart: i === 0 })),
  ];
}

export const sourcesOf = (t: Pick<Transfer, "source" | "more">): Source[] => [t.source, ...(t.more ?? [])];

/** מי שבשלב כזה עלול להחליף קבוצה בקרוב: כל מה שיותר קרוב לסגירה מעניין */
export const isRisky = (s: Stage) => ORDER.indexOf(s) < ORDER.indexOf("interest");
/** היעד ידוע, והוא מחוץ לליגה */
export const isLeaving = (t: Pick<Transfer, "to">) => t.to !== null && !isPremier(t.to);
/** מה צפוי לו, במילים. מה שכבר אושר הוא לא "עלול". */
export const riskOf = (t: Pick<Transfer, "to" | "stage">) => {
  const sure = t.stage === "official";
  return isLeaving(t) ? (sure ? "עוזב את הליגה" : "עלול לעזוב את הליגה") : sure ? "עובר קבוצה" : "עלול לעבור קבוצה";
};

/** קבוצות ברשימה: מי מגיע, מי עשוי לזוז, ומי לא צפוי */
export const GROUPS = [{ id: "all", label: "הכול" }, { id: "in", label: "מגיעים לליגה" }, { id: "move", label: "עשויים לזוז" }, { id: "quiet", label: "לא צפוי בינואר" }] as const;
export type Group = (typeof GROUPS)[number]["id"];
export const groupOf = (t: Transfer): Exclude<Group, "all"> => (t.stage === "unlikely" || t.stage === "stays" ? "quiet" : t.dir);

const wordsOf = (s: string) => new Set(fold(s).split(/[^a-z]+/));
const hasAll = (find: string, own: Set<string>) => [...wordsOf(find)].every((w) => own.has(w));

type Named = { name: string; fullName: string; team: string };
const namesOf = (p: Omit<Named, "team">) => wordsOf(`${p.fullName} ${p.name}`);

export const sameName = (find: string, p: Omit<Named, "team">) => hasAll(find, namesOf(p));

/** אושר במעקב, ולא נמצא בין החתימות: מי שעזב את הליגה, ומי שהגיע ו-FPL עוד לא הוסיף */
export const otherMoves = (transfers: LiveTransfer[], signings: Signing[]) =>
  transfers.filter((t) => t.stage === "official" && !signings.some((s) => (s.id !== null && s.id === t.id) || sameName(t.find, { name: s.name, fullName: s.name })));

/** הקבוצה שהשאילה אותו, ולכן הוא לא אמור לשחק נגדה */
export function loanedFrom(p: Named): string | null {
  const own = namesOf(p);
  return LOANS.find((l) => l.team === p.team && hasAll(l.find, own))?.parent ?? null;
}

/** הקבוצה שלו, וגם מי שהשאילה אותו: אף אחת מהן היא לא יעד */
export const ownersOf = (p: { name: string; from: string }) => [p.from, loanedFrom({ name: p.name, fullName: p.name, team: p.from })];

/** הדיווח על שחקן שכבר ב-FPL. הקבוצה נבדקת גם אחרי המעבר, כי FPL מעדכן אותה. */
export function transferFor(p: Named): Transfer | undefined {
  const own = namesOf(p);
  return TRANSFERS.find((t) => t.dir === "move" && (p.team === t.from || p.team === t.to) && hasAll(t.find, own));
}

/* ---------- כותרות חיות ---------- */

const FRESH = 3 * DAY;
const HOT = 3;
/** מה שנכתב בשלושת הימים האחרונים */
export const recent = (items: NewsItem[], now: number) => items.filter((i) => i.at !== null && now - Date.parse(i.at) < FRESH);

export type Signal = "closing" | "blocked" | null;
const SIGNAL: Partial<Record<Stage, Signal>> = { agreed: "closing", unlikely: "blocked", stays: "blocked" };
/** מה הכותרת רומזת, לפי אותה קריאה שקובעת את השלב. זה ניחוש לפי מילים, ולכן מוצג תמיד עם הכותרת עצמה. */
export const readSignal = (title: string, own: (string | null)[] = [], arriving = false): Signal => SIGNAL[readMove(title, own, arriving) ?? "interest"] ?? null;

/** כותרת על שחקן אחד לכל היותר. כשיש כמה, אי אפשר לדעת על מי מהם מדובר. מי שעוד לא ב-FPL נספר גם לפי הרשימה, כי לפעמים כתוב רק שם המשפחה. */
export function isSolo(i: Pick<NewsItem, "players" | "names" | "title">): boolean {
  const words = wordsOf(i.title);
  const arriving = TRANSFERS.filter((t) => t.dir === "in" && hasAll(t.find, words)).length;
  return i.players.length + Math.max(i.names?.length ?? 0, arriving) <= 1;
}

export interface Tracked { headlines: NewsItem[]; fresh: number; hot: boolean; signal: Signal }

/** מה כתבו לאחרונה על מעבר מהרשימה */
export function track(t: Transfer, id: number | null, items: NewsItem[], now: number): Tracked {
  // מי שב-FPL כבר זוהה בשרת. לאחרים מחפשים את השם, ושם מלא כשהמשפחה נפוצה (Hall, Scott).
  const name = t.dir === "in" ? t.find : t.name;
  const headlines = items.filter((i) => (id !== null ? i.players.some((p) => p.id === id) : hasAll(name, wordsOf(i.title)) || !!i.names?.some((n) => sameName(t.find, { name: n.name, fullName: n.name }))));
  const fresh = recent(headlines, now).length;
  const last = fresh && isSolo(headlines[0]!) ? headlines[0]!.title : null;
  return { headlines, fresh, hot: fresh >= HOT, signal: last ? readSignal(last, ownersOf(t), t.dir === "in") : null };
}

export interface Trend { player: NewsItem["players"][number]; count: number; latest: NewsItem }

/** שחקנים שחוזרים בכותרות ועוד לא ברשימה שנחקרה */
export function trending(items: NewsItem[], tracked: Set<number>, now: number, min = 2): Trend[] {
  const found = new Map<number, Trend>();
  for (const item of recent(items, now)) {
    for (const player of item.players) {
      if (tracked.has(player.id)) continue;
      const hit = found.get(player.id);
      if (hit) hit.count++;
      else found.set(player.id, { player, count: 1, latest: item });
    }
  }
  return [...found.values()].filter((t) => t.count >= min).sort((a, b) => b.count - a.count || newestFirst(a.latest, b.latest));
}
