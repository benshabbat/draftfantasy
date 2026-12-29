import { connection } from "next/server";
import { getNews } from "@/lib/news";

export async function GET() {
  await connection();
  try {
    return Response.json(await getNews(), { headers: { "cache-control": "no-store" } });
  } catch (err) {
    console.error("[news]", err);
    return Response.json({ error: "news_unavailable" }, { status: 502 });
  }
}
