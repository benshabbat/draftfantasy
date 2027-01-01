"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useStore } from "zustand";
import { timeLeft } from "@/lib/format";
import { myDuel, myRivalId } from "@/lib/league/duel";
import { sideOf } from "@/lib/league/fixtures";
import { toneOf, type FilterContext } from "@/lib/league/ownership";
import { betweenRounds, nextStop } from "@/lib/league/round";
import { xiRole } from "@/lib/match/match-lineup";
import { SEC } from "@/lib/time";
import type { LiveState, PlayerLive } from "@/lib/types";
import { createLeagueStore, type LeagueStore, type LeagueStoreApi } from "./league-store";
import { useSettings } from "./settings-store";

const StoreContext = createContext<LeagueStoreApi | null>(null);

export function LeagueStoreProvider({ initial, photos, children }: { initial: LiveState | null; photos: Record<string, string>; children: ReactNode }) {
  const [store] = useState(() => createLeagueStore(initial, photos));
  return <StoreContext value={store}>{children}</StoreContext>;
}

export function useLeagueApi(): LeagueStoreApi {
  const store = useContext(StoreContext);
  if (!store) throw new Error("חסר LeagueStoreProvider מעל הרכיב");
  return store;
}

/** כל ה-store: פעולות, טעינה, תקלות ומצב המסך. */
export const useLeague = <T,>(selector: (s: LeagueStore) => T): T => useStore(useLeagueApi(), selector);

/** רק נתוני הליגה. לשימוש בתוך <Ready>, שמוודא שהם כבר נטענו. */
export function useLive<T>(selector: (d: LiveState) => T): T {
  return useLeague((s) => {
    if (!s.data) throw new Error("useLive דורש נתונים טעונים");
    return selector(s.data);
  });
}

/** שחקן מהליגה, ואם הוא לא שם אז ממאגר החיפוש */
export const usePlayer = (id: number | null) =>
  useLeague((s) => (id === null ? undefined : s.data?.players[id] ?? s.pool?.[id]));
/** אותו חיפוש, לרשימה של שחקנים */
export function useFindPlayer(): (id: number) => PlayerLive | undefined {
  const players = useLeague((s) => s.data?.players);
  const pool = useLeague((s) => s.pool);
  return (id) => players?.[id] ?? pool?.[id];
}
/** האם הוא פותח היום. רק בין פרסום ההרכבים לבעיטה, אחר כך הדקות מספרות את זה. */
export const useXiRole = (p: PlayerLive | undefined) =>
  useLeague((s) => (p?.phase === "pre" && p.fixtureId !== null ? xiRole(s.lineups[p.fixtureId]?.[sideOf(p)], p.id) : null));
/** המספר שלי בליגה, או 0 לפני שהנתונים נטענו */
export const useMyEntryId = () =>
  useLeague((s) => Number(Object.entries(s.data?.managers ?? {}).find(([, m]) => m.isMe)?.[0] ?? 0));
export const useMyDuel = () => useLive(myDuel);
/** היריב שלי במחזור הנוכחי, ובמחזור הבא */
export const useMyRivalId = () => useLeague((s) => myRivalId(s.data));
export const useNextRivalId = () => useLeague((s) => s.data?.next?.opponentEntryId ?? null);

/** המחזור הבא, כשהנוכחי סגור והבא עוד לא התחיל. אחרת null. */
export const useBetween = () => useLeague((s) => betweenRounds(s.data));
/** המועד הקרוב של המחזור הבא וכמה נשאר אליו. השעון מתקדם לבד גם בין רענון לרענון. */
export function useNextStop() {
  const next = useLive((d) => d.next);
  const upcoming = useLive((d) => d.upcoming);
  // מתחילים מהשעה של הנתונים, כדי שהשרת והדפדפן יציירו אותו דבר
  const at = useLive((d) => d.updatedAt);
  const [now, setNow] = useState(at);
  useEffect(() => {
    const tick = () => setNow(new Date().toISOString());
    tick();
    const t = setInterval(tick, 20 * SEC);
    return () => clearInterval(t);
  }, [at]);
  const stop = nextStop({ next, upcoming }, now);
  const left = stop && timeLeft(stop.at, Date.parse(now));
  return stop && left && { ...stop, left };
}

/** כל שחקני FPL, גם מי שלא שייך לאף אחד. נטען רק כשמסך צריך אותם. */
export function usePool(needed = true) {
  const load = useLeague((s) => s.loadPool);
  useEffect(() => { if (needed) void load(); }, [needed, load]);
  return useLeague((s) => s.pool);
}
/** נתוני העונה, שנטענים כשמסך צריך אותם */
export function useSeason() {
  const load = useLeague((s) => s.loadSeason);
  useEffect(() => { void load(); }, [load]);
  return { season: useLeague((s) => s.season), error: useLeague((s) => s.seasonError), load };
}
/** מה שנחקר על מעבר של שחקן בינואר */
export const useTransferOf = (id: number) => useLeague((s) => s.news?.transfers.find((t) => t.id === id));

/** באיזה צבע להציג שחקן לפי מי שמחזיק בו, מול היריב הזה */
export function useToneOf(rivalId: number | null | undefined) {
  const managers = useLeague((s) => s.data?.managers) ?? {};
  return (ownerId: number | null | undefined) => toneOf(ownerId, managers, rivalId);
}
/** מי מחזיק בשחקן, ובאיזה צבע להציג את זה */
export function useOwner(ownerId: number | null | undefined) {
  return { owner: useLeague((s) => (ownerId ? s.data?.managers[ownerId] : undefined)), tone: useToneOf(useMyRivalId())(ownerId) };
}

/** מה שהסינון המשותף צריך לדעת על הליגה */
export function useFilterContext(): FilterContext {
  return {
    managers: useLeague((s) => s.data?.managers) ?? {},
    nextRival: useNextRivalId(),
    watch: useSettings((s) => s.watch),
  };
}
