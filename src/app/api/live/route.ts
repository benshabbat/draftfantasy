import type { NextRequest } from "next/server";
import { getLiveState } from "@/lib/fpl";

export async function GET(req: NextRequest) {
  const extra = (req.nextUrl.searchParams.get("watch") ?? "")
    .split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 50);
  try {
    return Response.json(await getLiveState(extra), { headers: { "cache-control": "no-store" } });
  } catch (err) {
    console.error("[live]", err);
    return Response.json({ error: "fpl_unavailable" }, { status: 502 });
  }
}
