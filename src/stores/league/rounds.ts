import type { Recap } from "@/lib/match/recap";
import type { Spots } from "@/lib/player/spots";
import { share } from "@/lib/share";
import type { Lineups, PlayerLive, Round, RoundPicks, SeasonStats, Stats, Timelines } from "@/lib/types";
import { byId, getJson, loader } from "./http";
import type { RoundsSlice, Slice } from "./types";

/** מה שנטען לפי דרישה: מהלך המשחקים, מחזורים אחרים ותפקידים */
export const roundsSlice: Slice<RoundsSlice> = (set, get) => ({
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

  season: null,
  seasonError: false,
  loadSeason: () => loader(set)<SeasonStats>("/api/stats", "seasonError", (season) => ({ season })),

  recaps: {},
  loadRecap: async (gw) => {
    // הרבה משחקים בבת אחת, אז ממתינים קצת יותר
    const v = await getJson<{ recap: Recap; players: PlayerLive[] }>(`/api/recap/${gw}`, 25_000).catch(() => null);
    set((s) => ({ recaps: { ...s.recaps, [gw]: v?.recap ?? s.recaps[gw] ?? null }, ...(v && { pool: { ...s.pool, ...byId(v.players) } }) }), false, "recap/done");
  },
});
