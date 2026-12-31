import { getSpots } from "@/lib/fpl";
import { json } from "@/lib/route";

export const GET = () => json("spots", getSpots);
