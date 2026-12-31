import { diff } from "@/lib/league/changes";
import { share } from "@/lib/share";
import type { LiveState } from "@/lib/types";
import { settingsStore } from "../settings-store";
import { getJson, GIVE_UP_MS } from "./http";
import type { LiveSlice, Slice } from "./types";

/** הנתונים החיים, מה השתנה מאז שהדף נפתח, וההודעות הקופצות */
export const liveSlice = (initial: LiveState | null): Slice<LiveSlice> => (set, get) => {
  /** מתי יצאה הבקשה האחרונה לנתונים החיים. תשובה של בקשה ישנה יותר לא נחשבת. */
  let sentAt = 0;
  let sent = 0;
  return {
    data: initial,
    error: false,
    refreshing: false,
    changes: [],
    toasts: [],
    refresh: async () => {
      // הטיימר של הוויתור עוצר כשהטלפון ישן, אז בודקים גם לפי השעון
      if (get().refreshing && Date.now() - sentAt < GIVE_UP_MS) return;
      sentAt = Date.now();
      const turn = ++sent;
      set({ refreshing: true }, false, "live/start");
      try {
        const { watch } = settingsStore.getState();
        const fresh = await getJson<LiveState>(watch.length ? `/api/live?watch=${watch.join(",")}` : "/api/live");
        if (turn !== sent) return;
        const { data: prev, changes, toasts } = get();
        const news = prev ? diff(prev, fresh) : [];
        const loud = news.filter((c) => c.tone !== "free" || watch.includes(c.playerId));
        set(
          {
            data: prev ? share(prev, fresh) : fresh,
            error: false,
            refreshing: false,
            ...(news.length ? { changes: [...news, ...changes].slice(0, 40) } : null),
            ...(loud.length ? { toasts: [...loud, ...toasts.filter((t) => !loud.some((l) => l.id === t.id))].slice(0, 3) } : null),
          },
          false,
          "live/done",
        );
      } catch {
        if (turn !== sent) return;
        // הנתונים האחרונים נשארים על המסך
        set({ error: true, refreshing: false }, false, "live/failed");
      }
    },
    dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }), false, "toast/dismiss"),
  };
};
