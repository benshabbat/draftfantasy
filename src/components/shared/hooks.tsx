"use client";

import { useEffect, useState, type ReactNode } from "react";

/** תצוגה של עמוד. קישור עם #linked פותח ישר אותה. */
export function useHashView<T extends string>(first: T, linked: T) {
  const state = useState<T>(first);
  const setView = state[1];
  useEffect(() => { if (location.hash === `#${linked}`) setView(linked); }, [linked, setView]);
  return state;
}

/** רשימה ארוכה מתחילה מקוצרת, עם כפתור שפותח אותה. max: כמה מראים גם כשהיא פתוחה. */
export function useShort<T>(list: T[], few: number, more: string, max = list.length): { shown: T[]; button: ReactNode } {
  const [all, setAll] = useState(false);
  return {
    shown: list.slice(0, all ? max : few),
    button: list.length > few && <button className="link more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "להציג פחות" : more}</button>,
  };
}

/** כמה שורות מוצגות, ואיך להוסיף עוד. כשהרשימה מתחלפת (key) מתחילים מחדש. */
export function useSteps(step: number, key: string): [shown: number, more: () => void] {
  const [at, setAt] = useState({ key, shown: step });
  if (at.key !== key) setAt({ key, shown: step });
  return [at.shown, () => setAt({ key, shown: at.shown + step })];
}
