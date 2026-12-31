import type { StateCreator } from "zustand/vanilla";
import type { Change } from "@/lib/league/changes";
import type { Recap } from "@/lib/match/recap";
import type { Spots } from "@/lib/player/spots";
import type { Lineups, LiveState, Market, NewsState, PlayerDetails, PlayerLive, Round, RoundPicks, SeasonStats, Stats, Timelines } from "@/lib/types";

export interface LiveSlice {
  data: LiveState | null;
  error: boolean;
  refreshing: boolean;
  /** כל מה שקרה מאז שהדף נפתח, החדש ראשון */
  changes: Change[];
  toasts: Change[];
  refresh: () => Promise<void>;
  dismissToast: (id: string) => void;
}

export interface RoundsSlice {
  /** מה קרה בכל משחק. ריק עד שנטען, או כשהמקור לא זמין. */
  timelines: Timelines;
  /** מי פותח בכל משחק, מרגע שההרכבים מתפרסמים */
  lineups: Lineups;
  stats: Stats;
  loadTimelines: () => Promise<void>;
  /** הכנה למחזורים שאחרי שלושת הקרובים. null: לא נטען */
  plans: Record<number, RoundPicks | null>;
  loadPlan: (gw: number) => Promise<void>;
  /** מחזורים עתידיים שנפתחו. null: לא נטען */
  rounds: Record<number, Round | null>;
  loadRound: (gw: number) => Promise<void>;
  /** התפקיד המדויק של כל שחקן. ריק עד שנטען, ואז מוצגת העמדה הכללית. */
  spots: Spots;
  loadSpots: () => Promise<void>;
  /** המספרים של כל העונה, לעמוד הנתונים */
  season: SeasonStats | null;
  seasonError: boolean;
  loadSeason: () => Promise<void>;
  /** מי הרשים בכל מחזור שנפתח. null: לא נטען */
  recaps: Record<number, Recap | null>;
  loadRecap: (gw: number) => Promise<void>;
}

export interface NewsSlice {
  news: NewsState | null;
  newsError: boolean;
  refreshNews: () => Promise<void>;
}

export interface SearchSlice {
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

export interface MarketSlice {
  market: Market | null;
  marketError: boolean;
  loadMarket: () => Promise<void>;
  /** תמונות שהמשתמש שם ב-public/players: שם קובץ מקופל או מספר שחקן, אל הכתובת */
  photos: Record<string, string>;
}

export interface UiSlice {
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

export type LeagueStore = LiveSlice & RoundsSlice & NewsSlice & SearchSlice & MarketSlice & UiSlice;

/** חלק אחד של ה-store. רואה את כל השאר דרך get. */
export type Slice<T> = StateCreator<LeagueStore, [["zustand/devtools", never]], [], T>;
export type Setter = Parameters<Slice<LeagueStore>>[0];
