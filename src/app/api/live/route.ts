import { getLiveState } from "@/lib/fpl";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await getLiveState(), { headers: { "cache-control": "no-store" } });
  } catch (err) {
    console.error("[live]", err);
    return Response.json({ error: "fpl_unavailable" }, { status: 502 });
  }
}
