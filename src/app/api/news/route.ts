import { getNews } from "@/lib/news";
import { json } from "@/lib/route";

export const GET = () => json("news", getNews);
