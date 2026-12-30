"use client";

import { fmtAgo } from "@/lib/format";
import { matchRank } from "@/lib/text";
import { PlayerName } from "./PlayerIcon";
import type { NewsItem } from "@/lib/types";
import { useLeague } from "@/stores/league-provider";
import { useSettings, type NewsFilter } from "@/stores/settings-store";

const FILTERS: { id: NewsFilter; label: string }[] = [
  { id: "all", label: "הכול" }, { id: "mine", label: "השחקנים שלי" }, { id: "league", label: "של היריבים" },
  { id: "free", label: "שחקנים פנויים" }, { id: "watch", label: "במעקב" },
];

/** הכותרות האחרונות, בלי סינון, לדף הראשי */
export function LatestNews({ limit }: { limit: number }) {
  const items = useLeague((s) => s.news?.items);
  if (!items) return <NewsPending />;
  return items.length ? <Items list={items.slice(0, limit)} compact /> : <p className="empty">אין כרגע חדשות מעברים.</p>;
}

export function NewsBoard() {
  const news = useLeague((s) => s.news);
  const q = useLeague((s) => s.newsQuery);
  const setQ = useLeague((s) => s.setNewsQuery);
  const managers = useLeague((s) => s.data?.managers);
  const filter = useSettings((s) => s.newsFilter);
  const setFilter = useSettings((s) => s.setNewsFilter);
  const watch = useSettings((s) => s.watch);
  if (!news) return <NewsPending />;

  const text = q.trim().toLowerCase();
  const list = news.items.filter((i) => {
    if (text && !i.title.toLowerCase().includes(text) && !i.players.some((p) => matchRank({ name: p.name, fullName: "" }, text) !== null)) return false;
    if (filter === "all") return true;
    return i.players.some((p) => {
      if (filter === "watch") return watch.includes(p.id);
      if (filter === "free") return p.ownerId === null;
      const mine = p.ownerId !== null && !!managers?.[p.ownerId]?.isMe;
      return filter === "mine" ? mine : p.ownerId !== null && !mine;
    });
  });

  return (
    <>
      <div className="news-tools">
        <div className="segmented" role="group" aria-label="סינון">
          {FILTERS.map((f) => <button key={f.id} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}</button>)}
        </div>
        <input type="search" dir="auto" placeholder="סינון לפי שחקן או קבוצה" aria-label="חיפוש בחדשות" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {news.failed.length > 0 && <p className="warn">לא הצלחנו לטעון עכשיו: {news.failed.join(", ")}.</p>}
      {list.length ? <Items list={list} /> : (
        <p className="empty">{filter === "all" && !text ? "אין כרגע חדשות מעברים." : "אין כותרות שמתאימות לסינון. אפשר לחזור ל״הכול״."}</p>
      )}
    </>
  );
}

function NewsPending() {
  const error = useLeague((s) => s.newsError);
  return <p className="empty">{error ? "החדשות לא נטענו. ננסה שוב בעוד כמה דקות." : "טוען חדשות"}</p>;
}

function Items({ list, compact }: { list: NewsItem[]; compact?: boolean }) {
  const managers = useLeague((s) => s.data?.managers);
  return (
    <ul className="news" data-compact={compact || undefined}>
      {list.map((i) => (
        <li key={i.id}>
          <a href={i.url} target="_blank" rel="noreferrer" dir="ltr" lang="en">{i.title}</a>
          <p>
            <span>{i.source}{i.at && <>, <time dateTime={i.at}>{fmtAgo(i.at)}</time></>}</span>
            {i.players.map((p) => {
              const o = p.ownerId === null ? null : managers?.[p.ownerId];
              return <em key={p.id} data-tone={o?.isMe ? "mine" : o ? "league" : "free"}><PlayerName id={p.id} name={p.name} fallback={p} /> {o ? (o.isMe ? "שלי" : o.manager) : "פנוי"}</em>;
            })}
          </p>
        </li>
      ))}
    </ul>
  );
}
