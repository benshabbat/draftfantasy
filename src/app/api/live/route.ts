import type { NextRequest } from "next/server";
import { getLiveState } from "@/lib/server/fpl";
import { json } from "@/lib/server/route";

export function GET(req: NextRequest) {
  const extra = (req.nextUrl.searchParams.get("watch") ?? "")
    .split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 50);
  return json("live", () => getLiveState(extra));
}
