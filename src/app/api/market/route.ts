import { getMarket } from "@/lib/fpl";
import { quickTransfers } from "@/lib/news";
import { json } from "@/lib/route";

export const GET = () => json("market", async () => getMarket(await quickTransfers()));
