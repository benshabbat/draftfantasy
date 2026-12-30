import { getTimelines } from "@/lib/fpl";
import { json } from "@/lib/route";

export const GET = () => json("timeline", getTimelines);
