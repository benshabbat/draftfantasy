import { getNews } from "@/lib/server/news";
import { json } from "@/lib/server/route";

export const GET = () => json("news", getNews);
