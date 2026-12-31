"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fmtAgo } from "@/lib/format";
import { unseen } from "@/lib/transfers/signings";
import type { Signing } from "@/lib/types";
import { useLeague, usePlayer } from "@/stores/league-provider";
import { settingsStore, useSettings } from "@/stores/settings-store";
import { TeamName } from "@/components/shared/Crest";
import { Icon } from "@/components/shared/icons";
import { OwnerTag } from "@/components/shared/Owner";
import { PosTag } from "@/components/shared/PosTag";
import { Pending } from "@/components/shared/ui";

/** במסך הבית: מי חתם ועוד לא ראיתי. נעלם אחרי שנכנסים לרשימה. */
export function NewSignings() {
  const list = useLeague((s) => s.news?.signings);
  const seen = useSettings((s) => s.signingsSeen);
  const loaded = useSettings((s) => s.loaded);
  const fresh = loaded && list ? unseen(list, seen) : [];
  if (!fresh.length) return null;
  return (
    <section className="next-step" aria-label="חתימות חדשות" aria-live="polite">
      <div>
        <h2>{fresh.length === 1 ? "חתימה חדשה" : `${fresh.length} חתימות חדשות`}</h2>
        <ul className="signed-names">{fresh.slice(0, 3).map((s) => <li key={s.key}><bdi>{s.name}</bdi> <TeamName team={s.to} />{!s.official && <small>לפי הכותרות</small>}</li>)}</ul>
        {fresh.length > 3 && <p>ועוד {fresh.length - 3}</p>}
      </div>
      <Link className="solid" href={{ pathname: "/transfers", hash: "signings" }}>לכל החתימות</Link>
    </section>
  );
}

/** כל מי שחתם בליגה בינואר */
export function SigningList() {
  const list = useLeague((s) => s.news?.signings);
  const error = useLeague((s) => s.newsError);
  const retry = useLeague((s) => s.refreshNews);
  const loaded = useSettings((s) => s.loaded);
  // מה שהיה חדש כשנכנסתי נשאר מסומן עד שיוצאים
  const [before, setBefore] = useState<string[] | null>(null);
  useEffect(() => {
    if (!loaded || !list) return;
    const { signingsSeen, markSignings } = settingsStore.getState();
    setBefore((b) => b ?? signingsSeen);
    markSignings(list.map((s) => s.key));
  }, [loaded, list]);

  // מי שעבר ולא שייך לאף אחד עוד לא נטען
  const missing = useLeague((s) => !s.pool && !!list?.some((x) => x.id !== null && !s.data?.players[x.id]));
  const loadPool = useLeague((s) => s.loadPool);
  useEffect(() => { if (missing) void loadPool(); }, [missing, loadPool]);

  if (!list) return <Pending error={error} loading="טוען את החתימות" failed="החתימות לא נטענו." retry={() => void retry()} />;
  const sure = list.filter((s) => !s.unsure); const rest = list.filter((s) => s.unsure);
  const row = (s: Signing) => <Row key={s.key} s={s} fresh={before !== null && !before.includes(s.key)} />;
  return (
    <>
      <p className="how">כל מי שחתם בקבוצה מהליגה בינואר, גם מי שלא היה במעקב. &quot;לפי הכותרות&quot;: דווח שנסגר או שהוא כבר בבדיקות, ו-FPL עוד לא עדכן.</p>
      {sure.length ? <ul className="feed signings">{sure.map(row)}</ul> : <p className="empty">עוד אין חתימות. החלון נפתח ב-1.1, וכל חתימה תופיע כאן לבד.</p>}
      {rest.length > 0 && <details><summary>נוספו ל-FPL בלי דיווח, כנראה מהנוער ({rest.length})</summary><ul className="feed signings">{rest.map(row)}</ul></details>}
    </>
  );
}

function Row({ s, fresh }: { s: Signing; fresh: boolean }) {
  const p = usePlayer(s.id);
  const openPlayer = useLeague((x) => x.openPlayer);
  return (
    <li data-new={fresh || undefined}>
      <div>
        <strong>{s.id !== null ? <button className="link" onClick={() => openPlayer(s.id!)}><bdi>{s.name}</bdi></button> : <bdi>{s.name}</bdi>} {s.type && <PosTag type={s.type} id={s.id ?? undefined} />}</strong>
        <span className="route">{s.from && <><TeamName team={s.from} /><i role="img" aria-label="אל"><Icon name="to" /></i></>}<TeamName team={s.to} /></span>
        <span className="feed-kind"><b data-kind={s.official ? "back" : "doubt"}>{s.official ? "ב-FPL" : "לפי הכותרות"}</b><small>{fresh && <em>חדש</em>} {s.at && <time dateTime={s.at}>{fmtAgo(s.at)}</time>}</small></span>
      </div>
      <p>{p && s.official ? <OwnerTag ownerId={p.ownerId} locked={p.locked} badge /> : !s.official && s.id === null && "עוד לא ב-FPL, אז אי אפשר לבקש אותו עדיין."}{s.source && <> <a href={s.source.url} target="_blank" rel="noreferrer"><Icon name="news" /><bdi>{s.source.title ?? s.source.name}</bdi></a></>}</p>
    </li>
  );
}
