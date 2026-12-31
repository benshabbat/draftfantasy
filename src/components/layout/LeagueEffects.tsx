"use client";

import { useEffect } from "react";
import { changeTitle } from "@/lib/league/changes";
import { useLeague, useLeagueApi } from "@/stores/league-provider";
import { settingsStore } from "@/stores/settings-store";

const LIVE_MS = 20_000;
const IDLE_MS = 120_000;
/** סמוך לבעיטה בודקים כמו בלייב, כדי לא לגלות באיחור שהמשחק התחיל */
const NEAR_MS = 3 * 60_000;
/** חדשות, המלצות ועדכונים על הסגלים */
const SLOW_MS = 5 * 60_000;

/** כל תופעות הלוואי במקום אחד: ריענון, כותרת הטאב והתראות. לא מצייר כלום. */
export function LeagueEffects() {
  const store = useLeagueApi();
  const title = useLeague((s) => {
    const d = s.data?.duels.find((x) => x.a.isMe);
    return d ? `${d.a.projected}:${d.b.projected} מול ${d.b.manager}` : null;
  });

  useEffect(() => {
    // אם יש שחקנים במעקב שלא הגיעו מהשרת, מביאים אותם מיד
    void Promise.resolve(settingsStore.persist.rehydrate()).then(() => {
      const { data, refresh } = store.getState();
      if (data && settingsStore.getState().watch.some((id) => !data.players[id])) void refresh();
    });
  }, [store]);

  // בזמן משחקים מתעדכנים כל 20 שניות, וגם סמוך לבעיטה, אחרת כל שתי דקות. טאב מוסתר ממשיך רק אם ביקשו התראות.
  useEffect(() => {
    const wanted = () => document.visibilityState === "visible" || settingsStore.getState().notify;
    const tick = () => { if (wanted()) { void store.getState().refresh(); void store.getState().loadTimelines(); } };
    const onShow = () => { if (document.visibilityState === "visible") tick(); };
    if (!store.getState().data) tick();
    else void store.getState().loadTimelines();
    let last = Date.now();
    const t = setInterval(() => {
      const { data } = store.getState();
      const now = Date.now();
      const soon = data?.live || data?.fixtures.some((f) => f.phase === "pre" && Date.parse(f.kickoff) - now < NEAR_MS);
      if (now - last < (soon ? LIVE_MS : IDLE_MS) - 1000) return;
      last = now;
      tick();
    }, LIVE_MS);
    document.addEventListener("visibilitychange", onShow);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", onShow); };
  }, [store]);

  useEffect(() => {
    const load = () => { const s = store.getState(); void s.refreshNews(); void s.loadMarket(); };
    load();
    const t = setInterval(load, SLOW_MS);
    return () => clearInterval(t);
  }, [store]);

  useEffect(() => { void store.getState().loadSpots(); }, [store]);

  useEffect(() => {
    if (title) document.title = title;
  }, [title]);

  useEffect(
    () =>
      store.subscribe((s, prev) => {
        if (s.changes === prev.changes || document.visibilityState === "visible") return;
        const { notify, watch } = settingsStore.getState();
        if (!notify || typeof Notification === "undefined" || Notification.permission !== "granted") return;
        const fresh = s.changes.slice(0, s.changes.findIndex((c) => c === prev.changes[0]) >>> 0);
        for (const c of fresh.filter((x) => x.tone === "mine" || x.tone === "rival" || watch.includes(x.playerId)).slice(0, 3)) {
          try {
            new Notification(changeTitle(c), { body: c.points === null ? c.detail : `${c.detail}, ${c.points} נקודות במחזור`, tag: c.id });
          } catch {
            // בחלק מהטלפונים אי אפשר ליצור התראה מתוך הדף
          }
        }
      }),
    [store],
  );

  return null;
}
