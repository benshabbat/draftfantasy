"use client";

import { useEffect, useMemo, useState } from "react";
import { fmtAgo } from "@/lib/format";
import type { NewsState } from "@/lib/types";
import { useLive } from "./LiveProvider";

export function useNews() {
  const [news, setNews] = useState<NewsState | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let on = true;
    const load = () =>
      fetch("/api/news", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((n: NewsState) => { if (on) { setNews(n); setError(false); } })
        .catch(() => { if (on) setError(true); });
    void load();
    const t = setInterval(load, 5 * 60_000);
    return () => { on = false; clearInterval(t); };
  }, []);
  return { news, error };
}

type Filter = "all" | "mine" | "league" | "free";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "הכול" }, { id: "mine", label: "השחקנים שלי" }, { id: "league", label: "של היריבים" }, { id: "free", label: "שחקנים פנויים" },
];

export function NewsList({ limit }: { limit?: number }) {
  const { news, error } = useNews();
  const { state } = useLive();
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");

  const items = useMemo(() => {
    const text = q.trim().toLowerCase();
    return (news?.items ?? []).filter((i) => {
      if (text && !i.title.toLowerCase().includes(text) && !i.players.some((p) => p.name.toLowerCase().includes(text))) return false;
      if (filter === "all") return true;
      return i.players.some((p) => {
        const me = p.ownerId !== null && state?.managers[p.ownerId]?.isMe;
        return filter === "mine" ? me : filter === "free" ? p.ownerId === null : p.ownerId !== null && !me;
      });
    });
  }, [news, filter, q, state]);

  if (!news) return <p className="empty">{error ? "החדשות לא נטענו. ננסה שוב בעוד כמה דקות." : "טוען חדשות"}</p>;
  const list = limit ? items.slice(0, limit) : items;

  return (
    <>
      {!limit && (
        <div className="news-tools">
          <div role="group" aria-label="סינון">
            {FILTERS.map((f) => <button key={f.id} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}</button>)}
          </div>
          <input type="search" dir="auto" placeholder="חיפוש שחקן או קבוצה באנגלית" aria-label="חיפוש בחדשות" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      )}
      {!limit && news.failed.length > 0 && <p className="warn">לא הצלחנו לטעון עכשיו: {news.failed.join(", ")}.</p>}
      {list.length === 0 ? (
        <p className="empty">{filter === "all" && !q ? "אין כרגע חדשות מעברים." : "אין כותרות שמתאימות לסינון. אפשר לחזור ל״הכול״."}</p>
      ) : (
        <ul className="news" data-compact={limit ? "" : undefined}>
          {list.map((i) => (
            <li key={i.id}>
              <a href={i.url} target="_blank" rel="noreferrer" dir="ltr" lang="en">{i.title}</a>
              <p>
                <span>{i.source}{i.at && <>, <time dateTime={i.at} suppressHydrationWarning>{fmtAgo(i.at)}</time></>}</span>
                {i.players.map((p) => {
                  const o = p.ownerId === null ? null : state?.managers[p.ownerId];
                  return <em key={p.id} data-tone={o?.isMe ? "mine" : o ? "league" : "free"}><bdi>{p.name}</bdi> {o ? (o.isMe ? "שלי" : o.manager) : "פנוי"}</em>;
                })}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
