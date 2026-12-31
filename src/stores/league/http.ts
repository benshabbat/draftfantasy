import { SEC } from "@/lib/time";
import type { PlayerLive } from "@/lib/types";
import type { LeagueStore, Setter } from "./types";

/** אחרי כמה זמן מוותרים על בקשה. בלי זה, בקשה שנתקעה כשהטלפון ננעל עוצרת את כל העדכונים. */
export const GIVE_UP_MS = 12 * SEC;
/** לבקשות שאוספות הרבה משחקים בבת אחת */
export const SLOW_MS = 25 * SEC;

export async function getJson<T>(url: string, giveUp = GIVE_UP_MS): Promise<T> {
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(giveUp) });
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return (await res.json()) as T;
}

/** שחקנים שהגיעו עם תשובה נכנסים למאגר, כדי שאפשר יהיה להציג ולפתוח גם מי שלא בליגה */
export const withPool = (s: LeagueStore, players: PlayerLive[]) => ({ pool: { ...s.pool, ...Object.fromEntries(players.map((p) => [p.id, p])) } });

/** טעינה ברקע. בתקלה הנתונים האחרונים נשארים, ורק הדגל נדלק. null: תקלה שלא מציגים. */
export const loader = (set: Setter) => async <T,>(
  url: string, flag: "newsError" | "poolError" | "marketError" | "seasonError" | null, done: (v: T, s: LeagueStore) => Partial<LeagueStore>, giveUp?: number,
) => {
  try {
    const v = await getJson<T>(url, giveUp);
    set((s) => ({ ...done(v, s), ...(flag && { [flag]: false }) }), false, `${url}/done`);
  } catch {
    if (flag) set({ [flag]: true }, false, `${url}/failed`);
  }
};

/** טעינה של פריט אחד לפי מספר, כמו מחזור או שחקן. בתקלה מה שכבר נטען נשאר, ואם אין כזה נשמר null. */
export const itemLoader = (set: Setter) => async <K extends "plans" | "rounds" | "recaps" | "details", T>(
  into: K, id: number, url: string, read: (v: T) => { item: LeagueStore[K][number]; players?: PlayerLive[] }, giveUp?: number,
) => {
  const got = await getJson<T>(`${url}/${id}`, giveUp).then(read).catch(() => null);
  set((s) => ({ [into]: { ...s[into], [id]: got?.item ?? s[into][id] ?? null }, ...(got?.players && withPool(s, got.players)) }), false, `${into}/done`);
};
