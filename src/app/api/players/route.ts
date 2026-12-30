import { getAllPlayers } from "@/lib/fpl";
import { json } from "@/lib/route";

export const GET = () => json("players", getAllPlayers);
