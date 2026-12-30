import { connection } from "next/server";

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
