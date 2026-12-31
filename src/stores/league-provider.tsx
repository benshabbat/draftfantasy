"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useStore } from "zustand";
import { toneOf, type FilterContext } from "@/lib/league/ownership";
import { xiRole } from "@/lib/match/match-lineup";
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
/** האם הוא פותח היום. רק בין פרסום ההרכבים לבעיטה, אחר כך הדקות מספרות את זה. */
export const useXiRole = (p: PlayerLive | undefined) =>
  useLeague((s) => (p?.phase === "pre" && p.fixtureId !== null ? xiRole(s.lineups[p.fixtureId]?.[p.home ? "h" : "a"], p.id) : null));
/** המספר שלי בליגה, או 0 לפני שהנתונים נטענו */
export const useMyEntryId = () =>
  useLeague((s) => Number(Object.entries(s.data?.managers ?? {}).find(([, m]) => m.isMe)?.[0] ?? 0));
export const useMyDuel = () => useLive((d) => d.duels.find((x) => x.a.isMe));

/** מי מחזיק בשחקן, ובאיזה צבע להציג את זה */
export function useOwner(ownerId: number | null | undefined) {
  const managers = useLeague((s) => s.data?.managers) ?? {};
  const rival = useLeague((s) => s.data?.duels.find((x) => x.a.isMe)?.b.entryId);
  return { owner: ownerId ? managers[ownerId] : undefined, tone: toneOf(ownerId, managers, rival) };
}

/** מה שהסינון המשותף צריך לדעת על הליגה */
export function useFilterContext(): FilterContext {
  return {
    managers: useLeague((s) => s.data?.managers) ?? {},
    nextRival: useLeague((s) => s.data?.next?.opponentEntryId ?? null),
    watch: useSettings((s) => s.watch),
  };
}
