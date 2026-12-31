import { LOANS, TRANSFERS } from "./january";
import type { PhotoIds } from "./player-photos";
import { fold } from "./text";
import type { NewsItem, Pos } from "./types";

export type Stage = "official" | "agreed" | "talks" | "wants_out" | "for_sale" | "interest" | "unlikely" | "stays";

export const STAGE_NAME: Record<Stage, string> = {
  official: "רשמי", agreed: "סוכם", talks: "במגעים", wants_out: "רוצה לעזוב", for_sale: "למכירה",
  interest: "עניין", unlikely: "פחות סביר", stays: "כנראה נשאר",
};

export interface Source { name: string; url: string }

/** מעבר שנחקר, או שנוסף לבד (ראו live-transfers.ts). in: מגיע מחוץ לליגה, move: כבר בליגה ועשוי לעזוב או לעבור קבוצה. */
export interface Transfer {
  dir: "in" | "move";
  name: string;
  photos?: PhotoIds;
  /** מילים מהשם, באותיות קטנות ובלי סימנים. כולן צריכות להופיע בכותרת, או בשם שלו ב-FPL. */
  find: string;
  /** קיצור של קבוצה מהליגה כמו ב-FPL, או שם של קבוצה מחוץ לליגה */
  from: string;
  /** null כשלא ידוע לאן, או כשהוא נשאר */
  to: string | null;
  /** רק למי שעוד לא ב-FPL */
  type?: Pos;
  stage: Stage;
  /** מתי ההסבר נבדק, אם זה אחרי הבדיקה של כל הרשימה (UPDATED) */
  checked?: string;
  note: string;
  /** מה זה אומר לדראפט */
  draft: string;
  source: Source;
  /** מקורות נוספים, מהחשוב לפחות חשוב */
  more?: Source[];
}

export const sourcesOf = (t: Pick<Transfer, "source" | "more">): Source[] => [t.source, ...(t.more ?? [])];

/** מי שבשלב כזה עלול להחליף קבוצה בקרוב */
export const isRisky = (s: Stage) => s === "official" || s === "talks" || s === "wants_out" || s === "for_sale";

/** קבוצות ברשימה: מי מגיע, מי עשוי לזוז, ומי לא צפוי */
export const GROUPS = [{ id: "all", label: "הכול" }, { id: "in", label: "מגיעים לליגה" }, { id: "move", label: "עשויים לזוז" }, { id: "quiet", label: "לא צפוי בינואר" }] as const;
export type Group = (typeof GROUPS)[number]["id"];
export const groupOf = (t: Transfer): Exclude<Group, "all"> => (t.stage === "unlikely" || t.stage === "stays" ? "quiet" : t.dir);

/** מהקרוב ביותר לסגירה אל הרחוק */
export const ORDER: Stage[] = ["official", "agreed", "talks", "wants_out", "for_sale", "interest", "unlikely", "stays"];
export const byStage = (a: Transfer, b: Transfer) => ORDER.indexOf(a.stage) - ORDER.indexOf(b.stage);

const wordsOf = (s: string) => new Set(fold(s).split(/[^a-z]+/));
const hasAll = (find: string, own: Set<string>) => [...wordsOf(find)].every((w) => own.has(w));

type Named = { name: string; fullName: string; team: string };
const namesOf = (p: Omit<Named, "team">) => wordsOf(`${p.fullName} ${p.name}`);

export const sameName = (find: string, p: Omit<Named, "team">) => hasAll(find, namesOf(p));

/** הקבוצה שהשאילה אותו, ולכן הוא לא אמור לשחק נגדה */
export function loanedFrom(p: Named): string | null {
  const own = namesOf(p);
  return LOANS.find((l) => l.team === p.team && hasAll(l.find, own))?.parent ?? null;
}

/** הדיווח על שחקן שכבר ב-FPL. הקבוצה נבדקת גם אחרי המעבר, כי FPL מעדכן אותה. */
export function transferFor(p: Named): Transfer | undefined {
  const own = namesOf(p);
  return TRANSFERS.find((t) => t.dir === "move" && (p.team === t.from || p.team === t.to) && hasAll(t.find, own));
}

/* ---------- כותרות חיות ---------- */

const FRESH_MS = 3 * 24 * 3600_000;
const HOT = 3;
const recent = (items: NewsItem[], now: number) => items.filter((i) => i.at !== null && now - Date.parse(i.at) < FRESH_MS);

export type Signal = "closing" | "blocked" | null;
const BLOCKED = /\b(rul(?:ed|es|ing) out|reject(?:s|ed)?|not for sale|not leaving|won.t (?:leave|sell|join)|(?:is|he.s|will be) staying|to stay|stays|turn(?:s|ed) down|blocked|collaps(?:e|ed)|off the table|not on the table|no deal)\b/i;
const CLOSING = /\b(here we go|medical|completes?|completed|confirm(?:s|ed) (?:signing|deal|transfer)|officially|signs for|deal (?:done|agreed)|fully agreed|unveil(?:s|ed)?)\b/i;

/** מה הכותרת רומזת. זה ניחוש לפי מילים, ולכן מוצג תמיד עם הכותרת עצמה. */
export const readSignal = (title: string): Signal => (BLOCKED.test(title) ? "blocked" : CLOSING.test(title) ? "closing" : null);

export interface Tracked { headlines: NewsItem[]; fresh: number; hot: boolean; signal: Signal }

/** מה כתבו לאחרונה על מעבר מהרשימה */
export function track(t: Transfer, id: number | null, items: NewsItem[], now: number): Tracked {
  // מי שב-FPL כבר זוהה בשרת. לאחרים מחפשים את השם, ושם מלא כשהמשפחה נפוצה (Hall, Scott).
  const name = t.dir === "in" ? t.find : t.name;
  const headlines = items.filter((i) => (id !== null ? i.players.some((p) => p.id === id) : hasAll(name, wordsOf(i.title)) || !!i.names?.some((n) => sameName(t.find, { name: n.name, fullName: n.name }))));
  const fresh = recent(headlines, now).length;
  return { headlines, fresh, hot: fresh >= HOT, signal: fresh ? readSignal(headlines[0]!.title) : null };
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
  return [...found.values()].filter((t) => t.count >= min).sort((a, b) => b.count - a.count || (b.latest.at ?? "").localeCompare(a.latest.at ?? ""));
}
