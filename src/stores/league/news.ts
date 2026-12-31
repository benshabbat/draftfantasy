import { share } from "@/lib/share";
import type { NewsState } from "@/lib/types";
import { loader } from "./http";
import type { NewsSlice, Slice } from "./types";

/** חדשות ומעקב מעברים */
export const newsSlice: Slice<NewsSlice> = (set) => ({
  news: null,
  newsError: false,
  refreshNews: () => loader(set)<NewsState>("/api/news", "newsError", (v, s) => ({ news: s.news ? share(s.news, v) : v })),
});
