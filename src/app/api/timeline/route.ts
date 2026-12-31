import { getTimelines } from "@/lib/server/fpl";
import { json } from "@/lib/server/route";

export const GET = () => json("timeline", getTimelines);
