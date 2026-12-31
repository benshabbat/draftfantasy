import { share } from "@/lib/share";
import type { Market, PlayerLive } from "@/lib/types";
import { byId, loader } from "./http";
import type { MarketSlice, Slice } from "./types";

/** השוק והתמונות המקומיות */
export const marketSlice = (photos: Record<string, string>): Slice<MarketSlice> => (set) => ({
  market: null,
  marketError: false,
  photos,
  loadMarket: () => loader(set)<{ market: Market; players: PlayerLive[] }>("/api/market", "marketError", ({ market, players }, s) => ({
    market: s.market ? share(s.market, market) : market,
    pool: { ...s.pool, ...byId(players) },
  })),
});
