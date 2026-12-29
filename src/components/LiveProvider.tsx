"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { diff, type Change } from "@/lib/changes";
import type { LiveState } from "@/lib/types";

const LIVE_MS = 20_000;
const IDLE_MS = 120_000;

interface Ctx {
  state: LiveState | null;
  error: boolean;
  refreshing: boolean;
  changes: Change[];
  toasts: Change[];
  dismiss: (id: string) => void;
  refresh: () => void;
  openPlayer: (id: number) => void;
  playerId: number | null;
  closePlayer: () => void;
}

const LiveContext = createContext<Ctx | null>(null);

export function useLive(): Ctx {
  const c = useContext(LiveContext);
  if (!c) throw new Error("useLive מחוץ ל-LiveProvider");
  return c;
}

export function LiveProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LiveState | null>(null);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [changes, setChanges] = useState<Change[]>([]);
  const [toasts, setToasts] = useState<Change[]>([]);
  const [playerId, setPlayerId] = useState<number | null>(null);
  const last = useRef<LiveState | null>(null);
  const busy = useRef(false);

  const load = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setRefreshing(true);
    try {
      const res = await fetch("/api/live", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const next = (await res.json()) as LiveState;
      if (last.current) {
        const fresh = diff(last.current, next);
        if (fresh.length) {
          setChanges((c) => [...fresh, ...c].slice(0, 40));
          setToasts((t) => [...fresh.filter((f) => f.tone !== "free"), ...t].slice(0, 3));
          notify(fresh);
        }
      }
      last.current = next;
      setState(next);
      setError(false);
    } catch {
      setError(true);
    } finally {
      busy.current = false;
      setRefreshing(false);
    }
  }, []);

  // בזמן משחקים מתעדכנים כל 20 שניות, אחרת כל שתי דקות.
  const isLive = state?.live ?? false;
  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), isLive ? LIVE_MS : IDLE_MS);
    const onShow = () => { if (document.visibilityState === "visible") void load(); };
    document.addEventListener("visibilitychange", onShow);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, [load, isLive]);

  const mine = state?.duels.find((d) => d.a.isMe);
  useEffect(() => {
    if (mine) document.title = `${mine.a.projected}:${mine.b.projected} מול ${mine.b.manager}`;
  }, [mine]);

  const dismiss = useCallback((id: string) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const value = useMemo<Ctx>(
    () => ({
      state, error, refreshing, changes, toasts, dismiss, refresh: () => void load(),
      openPlayer: setPlayerId, playerId, closePlayer: () => setPlayerId(null),
    }),
    [state, error, refreshing, changes, toasts, dismiss, load, playerId],
  );

  return <LiveContext value={value}>{children}</LiveContext>;
}

function notify(changes: Change[]) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted" || document.visibilityState === "visible") return;
  for (const c of changes.filter((x) => x.tone === "mine" || x.tone === "rival").slice(0, 3)) {
    try {
      new Notification(c.text, { body: `${c.detail}, ${c.points} נקודות במחזור`, tag: c.id });
    } catch {
      // בחלק מהטלפונים אי אפשר ליצור התראה מתוך הדף
    }
  }
}
