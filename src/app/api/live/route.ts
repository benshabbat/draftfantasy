import { connection } from "next/server";
import { getLiveState } from "@/lib/fpl";

export async function GET() {
  await connection();
  try {
    return Response.json(await getLiveState(), { headers: { "cache-control": "no-store" } });
  } catch (err) {
    console.error("[live]", err);
    return Response.json({ error: "fpl_unavailable" }, { status: 502 });
  }
}
