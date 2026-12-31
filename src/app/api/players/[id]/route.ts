import { getDetails } from "@/lib/server/fpl";
import { json } from "@/lib/server/route";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "bad_id" }, { status: 400 });
  return json("details", () => getDetails(id));
}
