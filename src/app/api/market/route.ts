import { getMarket } from "@/lib/server/fpl";
import { quickTransfers } from "@/lib/server/news";
import { json } from "@/lib/server/route";

export const GET = () => json("market", async () => getMarket(await quickTransfers()));
