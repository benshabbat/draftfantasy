import { share } from "@/lib/share";
import type { Market, PlayerLive } from "@/lib/types";
import { loader, withPool } from "./http";
import type { MarketSlice, Slice } from "./types";

/** השוק והתמונות המקומיות */
export const marketSlice = (photos: Record<string, string>): Slice<MarketSlice> => (set) => ({
  market: null,
  marketError: false,
  photos,
  loadMarket: () => loader(set)<{ market: Market; players: PlayerLive[] }>("/api/market", "marketError", (v, s) => ({ market: share(s.market, v.market), ...withPool(s, v.players) })),
});
