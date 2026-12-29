import { devtools } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import { diff, type Change } from "@/lib/changes";
import { share } from "@/lib/share";
import type { LiveState, NewsState } from "@/lib/types";
import { settingsStore } from "./settings-store";

/* ---------- נתונים חיים ---------- */
interface LiveSlice {
  data: LiveState | null;
  error: boolean;
  refreshing: boolean;
  /** כל מה שקרה מאז שהדף נפתח, החדש ראשון */
  changes: Change[];
  toasts: Change[];
  refresh: () => Promise<void>;
  dismissToast: (id: string) => void;
}

/* ---------- חדשות ---------- */
interface NewsSlice {
  news: NewsState | null;
  newsError: boolean;
  refreshNews: () => Promise<void>;
}

/* ---------- מצב המסך ---------- */
interface UiSlice {
  playerId: number | null;
  duelId: string | null;
  newsQuery: string;
  openPlayer: (id: number) => void;
  closePlayer: () => void;
  selectDuel: (id: string) => void;
  setNewsQuery: (q: string) => void;
}

export type LeagueStore = LiveSlice & NewsSlice & UiSlice;
export type LeagueStoreApi = ReturnType<typeof createLeagueStore>;

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return (await res.json()) as T;
}

/** store לכל בקשה, ולא משתנה גלובלי, כדי שנתונים לא יזלגו בין גולשים בשרת. */
export function createLeagueStore(initial: LiveState | null) {
  return createStore<LeagueStore>()(
    devtools(
      (set, get) => ({
        data: initial,
        error: false,
        refreshing: false,
        changes: [],
        toasts: [],
        refresh: async () => {
          if (get().refreshing) return;
          set({ refreshing: true }, false, "live/start");
          try {
            const fresh = await getJson<LiveState>("/api/live");
            const { data: prev, changes, toasts } = get();
            const news = prev ? diff(prev, fresh) : [];
            const { watch } = settingsStore.getState();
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
            // הנתונים האחרונים נשארים על המסך
            set({ error: true, refreshing: false }, false, "live/failed");
          }
        },
        dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }), false, "toast/dismiss"),

        news: null,
        newsError: false,
        refreshNews: async () => {
          try {
            const fresh = await getJson<NewsState>("/api/news");
            const prev = get().news;
            set({ news: prev ? share(prev, fresh) : fresh, newsError: false }, false, "news/done");
          } catch {
            set({ newsError: true }, false, "news/failed");
          }
        },

        playerId: null,
        duelId: null,
        newsQuery: "",
        openPlayer: (playerId) => set({ playerId }, false, "ui/openPlayer"),
        closePlayer: () => set({ playerId: null }, false, "ui/closePlayer"),
        selectDuel: (duelId) => set({ duelId }, false, "ui/selectDuel"),
        setNewsQuery: (newsQuery) => set({ newsQuery }, false, "ui/newsQuery"),
      }),
      { name: "league", enabled: process.env.NODE_ENV === "development" },
    ),
  );
}
