import { devtools } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import type { LiveState } from "@/lib/types";
import { liveSlice } from "./league/live";
import { marketSlice } from "./league/market";
import { newsSlice } from "./league/news";
import { roundsSlice } from "./league/rounds";
import { searchSlice } from "./league/search";
import type { LeagueStore } from "./league/types";
import { uiSlice } from "./league/ui";

export type { LeagueStore } from "./league/types";
export type LeagueStoreApi = ReturnType<typeof createLeagueStore>;

/** store לכל בקשה, ולא משתנה גלובלי, כדי שנתונים לא יזלגו בין גולשים בשרת. */
export function createLeagueStore(initial: LiveState | null, photos: Record<string, string> = {}) {
  return createStore<LeagueStore>()(
    devtools(
      (...a) => ({
        ...liveSlice(initial)(...a),
        ...roundsSlice(...a),
        ...newsSlice(...a),
        ...searchSlice(...a),
        ...marketSlice(photos)(...a),
        ...uiSlice(...a),
      }),
      { name: "league", enabled: process.env.NODE_ENV === "development" },
    ),
  );
}
