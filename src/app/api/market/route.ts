import { getMarket } from "@/lib/fpl";
import { json } from "@/lib/route";

export const GET = () => json("market", getMarket);
