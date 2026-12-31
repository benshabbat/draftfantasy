import { getSeasonStats } from "@/lib/server/fpl";
import { json } from "@/lib/server/route";

export const GET = () => json("stats", getSeasonStats);
