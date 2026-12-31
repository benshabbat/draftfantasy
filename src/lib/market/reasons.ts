import { EASE_NAME, venueAt } from "@/lib/format";
import { lookOf } from "@/lib/league/strength";
import { canPlay, readAvailability } from "@/lib/player/availability";
import { roleOf } from "@/lib/player/role";
import type { Duty, RawElement, Reason, RecentGame, Upcoming } from "@/lib/types";
import { DUTY_NAME } from "@/lib/player/set-pieces";

interface Facts {
  e: RawElement;
  /** המשחקים שלו באותו מחזור */
  games: Upcoming[];
  /** הקבוצה שהשאילה אותו, ולכן הוא לא משחק נגדה */
  parent: string | null;
  /** נקודות למחזור מתחילת העונה */
  average: number;
  recent: RecentGame[] | null;
  duties: Duty[];
  moving: boolean;
}

/** ממוצע נקודות בחודש האחרון שנחשב כושר גבוה */
export const HIGH_FORM = 4;
const tone = (n: number, good: number, bad: number): Reason["tone"] => (n >= good ? "pro" : n < bad ? "con" : "plain");

/** מה עומד מאחורי הציון של שחקן למחזור אחד. אותם נתונים שנכנסים לחישוב, החשוב ראשון. */
export function reasonsFor({ e, games, parent, average, recent, duties, moving }: Facts): Reason[] {
  const out: Reason[] = [];
  const add = (text: string, t: Reason["tone"]) => out.push({ text, tone: t });
  if (e.status !== "a") add(readAvailability(e.news).text || (e.status === "d" ? "בספק" : "לא כשיר"), "con");
  if (!games.length) add("אין לו משחק במחזור", "con");
  if (games.length > 1) add(`${games.length} משחקים במחזור`, "pro");
  for (const u of games) {
    const { level } = lookOf(e.element_type, parent, u);
    if (level === "barred") { add(`מושאל מ-${u.opponent}, אז לא משחק נגדה`, "con"); continue; }
    add(`משחק ${EASE_NAME[level]} ${venueAt(u.home)} מול ${u.opponent}`, level === "easy" ? "pro" : level === "hard" ? "con" : "plain");
  }
  const form = Number(e.form);
  add(`כושר ${form.toFixed(1)}`, tone(form, HIGH_FORM, 2.5));
  add(`${average.toFixed(1)} נק' למחזור העונה`, tone(average, 4, 2));
  const role = roleOf({ recent });
  if (role) add(role.detail, role.id === "regular" ? "pro" : role.id === "rotation" ? "plain" : "con");
  const takes = duties.filter((d) => d.acting).map((d) => DUTY_NAME[d.kind]);
  if (takes.length && canPlay(e.status)) add(`בועט ${takes.join(", ")}`, "pro");
  if (moving) add("עלול לעבור קבוצה (לא נספר בציון)", "con");
  return out;
}
