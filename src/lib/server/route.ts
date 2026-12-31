import { connection } from "next/server";

/** נתיב של מחזור אחד, /api/<name>/<gw> */
export const roundRoute = (name: string, load: (gw: number) => Promise<unknown>) =>
  async (_: Request, { params }: { params: Promise<{ gw: string }> }) => {
    const gw = Number((await params).gw);
    if (!Number.isInteger(gw) || gw < 1 || gw > 38) return Response.json({ error: "bad_round" }, { status: 400 });
    return json(name, () => load(gw));
  };

/** תשובת JSON טרייה, או 502 כשהמקור לא ענה */
export async function json(name: string, load: () => Promise<unknown>): Promise<Response> {
  await connection();
  try {
    return Response.json(await load(), { headers: { "cache-control": "no-store" } });
  } catch (err) {
    console.error(`[${name}]`, err);
    return Response.json({ error: "unavailable" }, { status: 502 });
  }
}
