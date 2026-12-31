import { getRound } from "@/lib/server/fpl";
import { roundRoute } from "@/lib/server/route";

export const GET = roundRoute("round", getRound);
