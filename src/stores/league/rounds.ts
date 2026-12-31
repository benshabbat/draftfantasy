import type { Recap } from "@/lib/match/recap";
import type { Spots } from "@/lib/player/spots";
import { share } from "@/lib/share";
import type { Lineups, PlayerLive, Round, RoundPicks, SeasonStats, Stats, Timelines } from "@/lib/types";
import { itemLoader, loader, SLOW_MS, withPool } from "./http";
import type { RoundsSlice, Slice } from "./types";

/** מה שנטען לפי דרישה: מהלך המשחקים, מחזורים אחרים ותפקידים */
export const roundsSlice: Slice<RoundsSlice> = (set) => ({
  timelines: {},
  lineups: {},
  stats: {},
  loadTimelines: () => loader(set)<{ timelines: Timelines; lineups: Lineups; stats: Stats; players: PlayerLive[] }>("/api/timeline", null, (v, s) => ({
    timelines: share(s.timelines, v.timelines), lineups: share(s.lineups, v.lineups), stats: share(s.stats, v.stats), ...withPool(s, v.players),
  })),

  plans: {},
  loadPlan: (gw) => itemLoader(set)("plans", gw, "/api/plan", (v: { plan: RoundPicks; players: PlayerLive[] }) => ({ item: v.plan, players: v.players })),
  rounds: {},
  loadRound: (gw) => itemLoader(set)("rounds", gw, "/api/round", (item: Round) => ({ item })),
  recaps: {},
  loadRecap: (gw) => itemLoader(set)("recaps", gw, "/api/recap", (v: { recap: Recap; players: PlayerLive[] }) => ({ item: v.recap, players: v.players }), SLOW_MS),

  spots: {},
  loadSpots: () => loader(set)<Spots>("/api/spots", null, (v, s) => ({ spots: share(s.spots, v) }), SLOW_MS),

  season: null,
  seasonError: false,
  loadSeason: () => loader(set)<SeasonStats>("/api/stats", "seasonError", (season) => ({ season })),
});
