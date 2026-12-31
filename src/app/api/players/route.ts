import { getAllPlayers } from "@/lib/server/fpl";
import { json } from "@/lib/server/route";

export const GET = () => json("players", getAllPlayers);
