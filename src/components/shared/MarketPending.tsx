"use client";

import { useLeague } from "@/stores/league-provider";
import { Pending } from "./ui";

/** מה שמוצג במקום תוכן שתלוי בחדשות */
export function NewsPending({ loading = "טוען חדשות", failed = "החדשות לא נטענו. ננסה שוב בעוד כמה דקות." }: { loading?: string; failed?: string }) {
  const error = useLeague((s) => s.newsError);
  const load = useLeague((s) => s.refreshNews);
  return <Pending error={error} loading={loading} failed={failed} retry={() => void load()} />;
}

/** מה שמוצג במקום כל תוכן שתלוי בשוק, עד שהוא נטען */
export function MarketPending({ loading, failed }: { loading: string; failed: string }) {
  const error = useLeague((s) => s.marketError);
  const load = useLeague((s) => s.loadMarket);
  return <Pending error={error} loading={loading} failed={failed} retry={() => void load()} />;
}
