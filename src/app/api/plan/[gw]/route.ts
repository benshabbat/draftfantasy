import { getPlan } from "@/lib/server/fpl";
import { quickTransfers } from "@/lib/server/news";
import { roundRoute } from "@/lib/server/route";

export const GET = roundRoute("plan", async (gw) => getPlan(gw, await quickTransfers()));
