import { MAX_COMPARE } from "@/lib/player/compare";
import type { PlayerDetails } from "@/lib/types";
import { getJson } from "./http";
import type { Slice, UiSlice } from "./types";

/** מצב המסך: כרטיס שחקן, השוואה, עימות נבחר */
export const uiSlice: Slice<UiSlice> = (set, get) => ({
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
});
