import { devtools } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import { diff, type Change } from "@/lib/changes";
import { MAX_COMPARE } from "@/lib/compare";
import type { Recap } from "@/lib/recap";
import { share } from "@/lib/share";
import type { Lineups, LiveState, Market, NewsState, PlayerDetails, PlayerLive, Round, RoundPicks, Stats, Timelines } from "@/lib/types";
import type { Spots } from "@/lib/spots";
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
  /** מה קרה בכל משחק. ריק עד שנטען, או כשהמקור לא זמין. */
  timelines: Timelines;
  /** מי פותח בכל משחק, מרגע שההרכבים מתפרסמים */
  lineups: Lineups;
  stats: Stats;
  loadTimelines: () => Promise<void>;
  /** מחזורים עתידיים שנפתחו. null: לא נטען */
  /** הכנה למחזורים שאחרי שלושת הקרובים. null: לא נטען */
  plans: Record<number, RoundPicks | null>;
  loadPlan: (gw: number) => Promise<void>;
  rounds: Record<number, Round | null>;
  loadRound: (gw: number) => Promise<void>;
  /** התפקיד המדויק של כל שחקן. ריק עד שנטען, ואז מוצגת העמדה הכללית. */
  spots: Spots;
  loadSpots: () => Promise<void>;
  /** מי הרשים בכל מחזור שנפתח. null: לא נטען */
  recaps: Record<number, Recap | null>;
  loadRecap: (gw: number) => Promise<void>;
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
  /** מה לעשות עם מי שנבחר: לפתוח כרטיס, או להוסיף להשוואה */
  searchFor: "open" | "compare";
  /** כל שחקני הליגה האנגלית. נטענים רק כשפותחים את החיפוש. */
  pool: Record<number, PlayerLive> | null;
  poolError: boolean;
  openSearch: (goal?: "open" | "compare") => void;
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
  /** פירוט לשחקנים שנפתח להם כרטיס. null: לא נטען */
  details: Record<number, PlayerDetails | null>;
  loadDetails: (id: number) => Promise<void>;
  duelId: string | null;
  newsQuery: string;
  /** התוצאה הגדולה על המסך, אז אין צורך בקטנה שבכותרת */
  scoreVisible: boolean;
  setScoreVisible: (v: boolean) => void;
  openPlayer: (id: number) => void;
  closePlayer: () => void;
  selectDuel: (id: string) => void;
  /** השחקנים בחלון ההשוואה. ריק: סגור. */
  compare: number[];
  setCompare: (ids: number[]) => void;
  setNewsQuery: (q: string) => void;
}

export type LeagueStore = LiveSlice & NewsSlice & SearchSlice & MarketSlice & UiSlice;
export type LeagueStoreApi = ReturnType<typeof createLeagueStore>;

/** אחרי כמה זמן מוותרים על בקשה. בלי זה, בקשה שנתקעה כשהטלפון ננעל עוצרת את כל העדכונים. */
const GIVE_UP_MS = 12_000;

async function getJson<T>(url: string, giveUp = GIVE_UP_MS): Promise<T> {
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(giveUp) });
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return (await res.json()) as T;
}

const byId = (list: PlayerLive[]) => Object.fromEntries(list.map((p) => [p.id, p]));

/** store לכל בקשה, ולא משתנה גלובלי, כדי שנתונים לא יזלגו בין גולשים בשרת. */
export function createLeagueStore(initial: LiveState | null, photos: Record<string, string> = {}) {
  return createStore<LeagueStore>()(
    devtools(
      (set, get) => {
        /** מתי יצאה הבקשה האחרונה לנתונים החיים. תשובה של בקשה ישנה יותר לא נחשבת. */
        let sentAt = 0;
        let sent = 0;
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

        timelines: {},
        lineups: {},
        stats: {},
        loadTimelines: async () => {
          const v = await getJson<{ timelines: Timelines; lineups: Lineups; stats: Stats; players: PlayerLive[] }>("/api/timeline").catch(() => null);
          if (v) set((s) => ({ timelines: share(s.timelines, v.timelines), lineups: share(s.lineups, v.lineups), stats: share(s.stats, v.stats), pool: { ...s.pool, ...byId(v.players) } }), false, "timeline/done");
        },

        plans: {},
        loadPlan: async (gw) => {
          const v = await getJson<{ plan: RoundPicks; players: PlayerLive[] }>(`/api/plan/${gw}`).catch(() => null);
          set((s) => ({ plans: { ...s.plans, [gw]: v?.plan ?? s.plans[gw] ?? null }, ...(v && { pool: { ...s.pool, ...byId(v.players) } }) }), false, "plan/done");
        },
        rounds: {},
        loadRound: async (gw) => {
          const fresh = await getJson<Round>(`/api/round/${gw}`).catch(() => get().rounds[gw] ?? null);
          set((s) => ({ rounds: { ...s.rounds, [gw]: fresh } }), false, "round/done");
        },

        spots: {},
        loadSpots: async () => {
          const spots = await getJson<Spots>("/api/spots", 25_000).catch(() => null);
          if (spots) set((s) => ({ spots: share(s.spots, spots) }), false, "spots/done");
        },

        recaps: {},
        loadRecap: async (gw) => {
          // הרבה משחקים בבת אחת, אז ממתינים קצת יותר
          const v = await getJson<{ recap: Recap; players: PlayerLive[] }>(`/api/recap/${gw}`, 25_000).catch(() => null);
          set((s) => ({ recaps: { ...s.recaps, [gw]: v?.recap ?? s.recaps[gw] ?? null }, ...(v && { pool: { ...s.pool, ...byId(v.players) } }) }), false, "recap/done");
        },

        news: null,
        newsError: false,
        refreshNews: () => load<NewsState>("/api/news", "newsError", (v, s) => ({ news: s.news ? share(s.news, v) : v })),

        searchOpen: false,
        searchFor: "open",
        pool: null,
        poolError: false,
        openSearch: (searchFor = "open") => {
          set({ searchOpen: true, searchFor, playerId: null }, false, "search/open");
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
          void get().loadDetails(playerId);
        },
        details: {},
        loadDetails: async (id) => {
          const fresh = await getJson<PlayerDetails>(`/api/players/${id}`).catch(() => get().details[id] ?? null);
          set((s) => ({ details: { ...s.details, [id]: fresh } }), false, "player/details");
        },
        closePlayer: () => set({ playerId: null }, false, "ui/closePlayer"),
        compare: [],
        setCompare: (ids) => {
          const compare = [...new Set(ids)].slice(0, MAX_COMPARE);
          set({ compare, searchOpen: false, playerId: null }, false, "ui/compare");
          for (const id of compare) if (!get().details[id]) void get().loadDetails(id);
        },
        selectDuel: (duelId) => set({ duelId }, false, "ui/selectDuel"),
        setNewsQuery: (newsQuery) => set({ newsQuery }, false, "ui/newsQuery"),
        };
      },
      { name: "league", enabled: process.env.NODE_ENV === "development" },
    ),
  );
}
