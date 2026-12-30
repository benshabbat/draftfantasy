import { devtools } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import { diff, type Change } from "@/lib/changes";
import { share } from "@/lib/share";
import type { LiveState, Market, NewsState, PlayerGame, PlayerLive } from "@/lib/types";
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

/* ---------- חיפוש ---------- */
interface SearchSlice {
  searchOpen: boolean;
  /** כל שחקני הליגה האנגלית. נטענים רק כשפותחים את החיפוש. */
  pool: Record<number, PlayerLive> | null;
  poolError: boolean;
  openSearch: () => void;
  closeSearch: () => void;
  loadPool: () => Promise<void>;
}

/* ---------- שוק ---------- */
interface MarketSlice {
  market: Market | null;
  marketError: boolean;
  loadMarket: () => Promise<void>;
  /** תמונות שהמשתמש שם ב-public/players: שם קובץ מקופל או מספר שחקן, אל הכתובת */
  photos: Record<string, string>;
}

/* ---------- מצב המסך ---------- */
interface UiSlice {
  playerId: number | null;
  /** המשחקים של שחקנים שנפתח להם כרטיס. null: לא נטען */
  history: Record<number, PlayerGame[] | null>;
  loadHistory: (id: number) => Promise<void>;
  duelId: string | null;
  newsQuery: string;
  /** התוצאה הגדולה על המסך, אז אין צורך בקטנה שבכותרת */
  scoreVisible: boolean;
  setScoreVisible: (v: boolean) => void;
  openPlayer: (id: number) => void;
  closePlayer: () => void;
  selectDuel: (id: string) => void;
  setNewsQuery: (q: string) => void;
}

export type LeagueStore = LiveSlice & NewsSlice & SearchSlice & MarketSlice & UiSlice;
export type LeagueStoreApi = ReturnType<typeof createLeagueStore>;

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return (await res.json()) as T;
}

const byId = (list: PlayerLive[]) => Object.fromEntries(list.map((p) => [p.id, p]));

/** store לכל בקשה, ולא משתנה גלובלי, כדי שנתונים לא יזלגו בין גולשים בשרת. */
export function createLeagueStore(initial: LiveState | null, photos: Record<string, string> = {}) {
  return createStore<LeagueStore>()(
    devtools(
      (set, get) => {
        /** טעינה ברקע. בתקלה הנתונים האחרונים נשארים, ורק הדגל נדלק. */
        const load = async <T,>(url: string, flag: "newsError" | "poolError" | "marketError", done: (v: T, s: LeagueStore) => Partial<LeagueStore>) => {
          try {
            const v = await getJson<T>(url);
            set((s) => ({ ...done(v, s), [flag]: false }), false, `${url}/done`);
          } catch {
            set({ [flag]: true }, false, `${url}/failed`);
          }
        };
        return {
        data: initial,
        error: false,
        refreshing: false,
        changes: [],
        toasts: [],
        refresh: async () => {
          if (get().refreshing) return;
          set({ refreshing: true }, false, "live/start");
          try {
            const { watch } = settingsStore.getState();
            const fresh = await getJson<LiveState>(watch.length ? `/api/live?watch=${watch.join(",")}` : "/api/live");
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
            // הנתונים האחרונים נשארים על המסך
            set({ error: true, refreshing: false }, false, "live/failed");
          }
        },
        dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }), false, "toast/dismiss"),

        news: null,
        newsError: false,
        refreshNews: () => load<NewsState>("/api/news", "newsError", (v, s) => ({ news: s.news ? share(s.news, v) : v })),

        searchOpen: false,
        pool: null,
        poolError: false,
        openSearch: () => {
          set({ searchOpen: true, playerId: null }, false, "search/open");
          void get().loadPool();
        },
        closeSearch: () => set({ searchOpen: false }, false, "search/close"),
        loadPool: () => load<PlayerLive[]>("/api/players", "poolError", (v, s) => ({ pool: { ...s.pool, ...byId(v) } })),

        market: null,
        marketError: false,
        photos,
        loadMarket: () => load<{ market: Market; players: PlayerLive[] }>("/api/market", "marketError", ({ market, players }, s) => ({
          market: s.market ? share(s.market, market) : market,
          pool: { ...s.pool, ...byId(players) },
        })),

        playerId: null,
        duelId: null,
        newsQuery: "",
        scoreVisible: false,
        setScoreVisible: (scoreVisible) => { if (get().scoreVisible !== scoreVisible) set({ scoreVisible }, false, "ui/scoreVisible"); },
        openPlayer: (playerId) => {
          set({ playerId, searchOpen: false }, false, "ui/openPlayer");
          void get().loadHistory(playerId);
        },
        history: {},
        loadHistory: async (id) => {
          const games = await getJson<PlayerGame[]>(`/api/players/${id}`).catch(() => get().history[id] ?? null);
          set((s) => ({ history: { ...s.history, [id]: games } }), false, "player/history");
        },
        closePlayer: () => set({ playerId: null }, false, "ui/closePlayer"),
        selectDuel: (duelId) => set({ duelId }, false, "ui/selectDuel"),
        setNewsQuery: (newsQuery) => set({ newsQuery }, false, "ui/newsQuery"),
        };
      },
      { name: "league", enabled: process.env.NODE_ENV === "development" },
    ),
  );
}
