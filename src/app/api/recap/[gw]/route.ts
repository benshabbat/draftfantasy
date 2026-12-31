import { getRecap } from "@/lib/server/fpl";
import { roundRoute } from "@/lib/server/route";

export const GET = roundRoute("recap", getRecap);
