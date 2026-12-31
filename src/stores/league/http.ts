import type { PlayerLive } from "@/lib/types";
import type { LeagueStore, Setter } from "./types";

/** אחרי כמה זמן מוותרים על בקשה. בלי זה, בקשה שנתקעה כשהטלפון ננעל עוצרת את כל העדכונים. */
export const GIVE_UP_MS = 12_000;

export async function getJson<T>(url: string, giveUp = GIVE_UP_MS): Promise<T> {
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(giveUp) });
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return (await res.json()) as T;
}

export const byId = (list: PlayerLive[]) => Object.fromEntries(list.map((p) => [p.id, p]));

/** טעינה ברקע. בתקלה הנתונים האחרונים נשארים, ורק הדגל נדלק. */
export const loader = (set: Setter) => async <T,>(url: string, flag: "newsError" | "poolError" | "marketError" | "seasonError", done: (v: T, s: LeagueStore) => Partial<LeagueStore>) => {
  try {
    const v = await getJson<T>(url);
    set((s) => ({ ...done(v, s), [flag]: false }), false, `${url}/done`);
  } catch {
    set({ [flag]: true }, false, `${url}/failed`);
  }
};
