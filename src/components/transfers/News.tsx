"use client";

import { fmtAgo } from "@/lib/format";
import { passes, type Filter } from "@/lib/league/ownership";
import { matchRank } from "@/lib/text";
import type { NewsItem } from "@/lib/types";
import { useFilterContext, useLeague } from "@/stores/league-provider";
import { OwnerTag } from "@/components/shared/Owner";
import { PlayerName } from "@/components/shared/PlayerIcon";
import { Pending } from "@/components/shared/ui";

const SHOWN = 60;

/** הכותרות האחרונות, בלי סינון, לדף הראשי */
export function LatestNews({ limit }: { limit: number }) {
  const items = useLeague((s) => s.news?.items);
  if (!items) return <NewsPending />;
  return items.length ? <Items list={items.slice(0, limit)} compact /> : <p className="empty">אין כרגע חדשות מעברים.</p>;
}

export function NewsBoard({ filter }: { filter: Filter }) {
  const news = useLeague((s) => s.news);
  const q = useLeague((s) => s.newsQuery);
  const setQ = useLeague((s) => s.setNewsQuery);
  const ctx = useFilterContext();
  if (!news) return <NewsPending />;

  const text = q.trim().toLowerCase();
  const found = (i: NewsItem) => i.title.toLowerCase().includes(text) || i.players.some((p) => matchRank({ name: p.name, fullName: "" }, text) !== null);
  const list = news.items.filter((i) => (!text || found(i)) && (filter === "all" || i.players.some((p) => passes(filter, p, ctx)))).slice(0, SHOWN);

  return (
    <>
      <input className="news-search" type="search" dir="auto" placeholder="סינון לפי שחקן או קבוצה" aria-label="חיפוש בכותרות" value={q} onChange={(e) => setQ(e.target.value)} />
      {news.failed.length > 0 && <p className="warn">לא הצלחנו לטעון עכשיו: {news.failed.join(", ")}.</p>}
      {list.length ? <Items list={list} /> : (
        <p className="empty">{filter === "all" && !text ? "אין כרגע חדשות מעברים." : "אין כותרות שמתאימות לסינון. אפשר לחזור ל״הכול״."}</p>
      )}
    </>
  );
}

function NewsPending() {
  return <Pending error={useLeague((s) => s.newsError)} loading="טוען חדשות" failed="החדשות לא נטענו. ננסה שוב בעוד כמה דקות." />;
}

function Items({ list, compact }: { list: NewsItem[]; compact?: boolean }) {
  return (
    <ul className="news" data-compact={compact || undefined}>
      {list.map((i) => (
        <li key={i.id}>
          <a href={i.url} target="_blank" rel="noreferrer" dir="ltr" lang="en">{i.title}</a>
          <p>
            <span>{i.source}{i.at && <>, <time dateTime={i.at}>{fmtAgo(i.at)}</time></>}</span>
            {i.players.map((p) => <em key={p.id}><PlayerName id={p.id} name={p.name} fallback={p} /> <OwnerTag ownerId={p.ownerId} /></em>)}
          </p>
        </li>
      ))}
    </ul>
  );
}
