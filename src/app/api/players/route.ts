import { connection } from "next/server";
import { getAllPlayers } from "@/lib/fpl";

export async function GET() {
  await connection();
  try {
    return Response.json(await getAllPlayers(), { headers: { "cache-control": "no-store" } });
  } catch (err) {
    console.error("[players]", err);
    return Response.json({ error: "fpl_unavailable" }, { status: 502 });
  }
}
