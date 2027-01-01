"use client";

import { useEffect } from "react";
import { changeTitle } from "@/lib/league/changes";
import { myDuel } from "@/lib/league/duel";
import { betweenRounds } from "@/lib/league/round";
import { MINUTE, SEC } from "@/lib/time";
import { unseen } from "@/lib/transfers/signings";
import type { Signing } from "@/lib/types";
import { useLeague, useLeagueApi } from "@/stores/league-provider";
import { settingsStore } from "@/stores/settings-store";

const LIVE_MS = 20 * SEC;
const IDLE_MS = 2 * MINUTE;
/** סמוך לבעיטה בודקים כמו בלייב, כדי לא לגלות באיחור שהמשחק התחיל */
const NEAR_MS = 3 * MINUTE;
/** חדשות, המלצות ועדכונים על הסגלים */
const SLOW_MS = 5 * MINUTE;

/** כל תופעות הלוואי במקום אחד: ריענון, כותרת הטאב והתראות. לא מצייר כלום. */
export function LeagueEffects() {
  const store = useLeagueApi();
  const title = useLeague((s) => {
    const next = betweenRounds(s.data);
    if (next) return next.opponent ? `מחזור ${next.gw} מול ${next.opponent}` : `מחזור ${next.gw}`;
    const d = myDuel(s.data);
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
        if (!notify || !canNotify()) return;
        const fresh = s.changes.slice(0, s.changes.findIndex((c) => c === prev.changes[0]) >>> 0);
        for (const c of fresh.filter((x) => x.tone === "mine" || x.tone === "rival" || watch.includes(x.playerId)).slice(0, 3)) {
          send(changeTitle(c), c.points === null ? c.detail : `${c.detail}, ${c.points} נקודות במחזור`, c.id);
        }
      }),
    [store],
  );

  // חתימה חדשה: התראה אחת לכל אחת, גם כשהאתר פתוח ברקע
  useEffect(
    () =>
      store.subscribe((s, prev) => {
        const { notify, loaded, signingsSeen, signingsTold, markTold } = settingsStore.getState();
        if (!s.news || s.news === prev.news || !loaded || !notify || document.visibilityState === "visible" || !canNotify()) return;
        const fresh = unseen(s.news.signings, [...signingsSeen, ...signingsTold]);
        if (!fresh.length) return;
        markTold(fresh.map((x) => x.key));
        const line = (x: Signing) => `${x.name} ל-${x.to}${x.official ? "" : ", לפי הכותרות"}`;
        if (fresh.length > 3) send(`${fresh.length} חתימות חדשות`, fresh.map(line).join("\n"), "signings");
        else for (const x of fresh) send(`חתימה: ${x.name}`, line(x), x.key);
      }),
    [store],
  );

  return null;
}

const canNotify = () => typeof Notification !== "undefined" && Notification.permission === "granted";
function send(title: string, body: string, tag: string) {
  try {
    new Notification(title, { body, tag });
  } catch {
    // בחלק מהטלפונים אי אפשר ליצור התראה מתוך הדף
  }
}
