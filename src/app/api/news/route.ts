import { getNews } from "@/lib/news";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await getNews(), { headers: { "cache-control": "no-store" } });
  } catch (err) {
    console.error("[news]", err);
    return Response.json({ error: "news_unavailable" }, { status: 502 });
  }
}
