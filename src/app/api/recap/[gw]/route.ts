import { getRecap } from "@/lib/fpl";
import { json } from "@/lib/route";

export async function GET(_: Request, { params }: { params: Promise<{ gw: string }> }) {
  const gw = Number((await params).gw);
  if (!Number.isInteger(gw) || gw < 1 || gw > 38) return Response.json({ error: "bad_round" }, { status: 400 });
  return json("recap", () => getRecap(gw));
}
