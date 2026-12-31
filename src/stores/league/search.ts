import type { PlayerLive } from "@/lib/types";
import { byId, loader } from "./http";
import type { SearchSlice, Slice } from "./types";

/** חיפוש, ומאגר כל שחקני הליגה האנגלית */
export const searchSlice: Slice<SearchSlice> = (set, get) => ({
  searchOpen: false,
  searchFor: "open",
  pool: null,
  poolError: false,
  openSearch: (searchFor = "open") => {
    set({ searchOpen: true, searchFor, playerId: null }, false, "search/open");
    void get().loadPool();
  },
  closeSearch: () => set({ searchOpen: false }, false, "search/close"),
  loadPool: () => loader(set)<PlayerLive[]>("/api/players", "poolError", (v, s) => ({ pool: { ...s.pool, ...byId(v) } })),
});
