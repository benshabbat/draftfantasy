"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useStore } from "zustand";
import type { LiveState } from "@/lib/types";
import { createLeagueStore, type LeagueStore, type LeagueStoreApi } from "./league-store";

const StoreContext = createContext<LeagueStoreApi | null>(null);

export function LeagueStoreProvider({ initial, children }: { initial: LiveState | null; children: ReactNode }) {
  const [store] = useState(() => createLeagueStore(initial));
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

export const usePlayer = (id: number) => useLive((d) => d.players[id]);
export const useMyDuel = () => useLive((d) => d.duels.find((x) => x.a.isMe));
