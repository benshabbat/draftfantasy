"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { count } from "@/lib/format";
import { unseen } from "@/lib/transfers/signings";
import type { Signing } from "@/lib/types";
import { useLeague, usePlayer, usePool } from "@/stores/league-provider";
import { settingsStore, useSettings } from "@/stores/settings-store";
import { TeamName } from "@/components/shared/Crest";
import { Icon } from "@/components/shared/icons";
import { NewsPending } from "@/components/shared/MarketPending";
import { OwnerTag } from "@/components/shared/Owner";
import { PlayerButton } from "@/components/shared/PlayerButton";
import { PosTag } from "@/components/shared/PosTag";
import { Ext, FeedKind } from "@/components/shared/text";
import { Route } from "./Route";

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
        <h2>{count(fresh.length, "חתימה חדשה", "חתימות חדשות")}</h2>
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
  usePool(useLeague((s) => !!list?.some((x) => x.id !== null && !s.data?.players[x.id])));

  if (!list) return <NewsPending loading="טוען את החתימות" failed="החתימות לא נטענו." />;
  const sure = list.filter((s) => !s.unsure); const rest = list.filter((s) => s.unsure);
  const row = (s: Signing) => <Row key={s.key} s={s} fresh={before !== null && !before.includes(s.key)} />;
  return (
    <>
      <p className="how">כל מי שחתם בקבוצה מהליגה בינואר, גם מי שלא היה במעקב. &quot;לפי הכותרות&quot;: דווח שנסגר או שהוא כבר בבדיקות, ו-FPL עוד לא עדכן.</p>
      {sure.length ? <ul className="feed signings lined">{sure.map(row)}</ul> : <p className="empty">עוד אין חתימות. החלון נפתח ב-1.1, וכל חתימה תופיע כאן לבד.</p>}
      {rest.length > 0 && <details><summary>נוספו ל-FPL בלי דיווח, כנראה מהנוער ({rest.length})</summary><ul className="feed signings lined">{rest.map(row)}</ul></details>}
    </>
  );
}

function Row({ s, fresh }: { s: Signing; fresh: boolean }) {
  const p = usePlayer(s.id);
  return (
    <li data-new={fresh || undefined}>
      <div>
        <strong>{s.id !== null ? <PlayerButton id={s.id} className="link"><bdi>{s.name}</bdi></PlayerButton> : <bdi>{s.name}</bdi>} {s.type && <PosTag type={s.type} id={s.id ?? undefined} />}</strong>
        <Route from={s.from} to={s.to} />
        <FeedKind kind={s.official ? "back" : "doubt"} fresh={fresh} at={s.at}>{s.official ? "ב-FPL" : "לפי הכותרות"}</FeedKind>
      </div>
      <p>{p && s.official ? <OwnerTag ownerId={p.ownerId} locked={p.locked} badge /> : !s.official && s.id === null && "עוד לא ב-FPL, אז אי אפשר לבקש אותו עדיין."}{s.source && <> <Ext href={s.source.url}><Icon name="news" /><bdi>{s.source.title ?? s.source.name}</bdi></Ext></>}</p>
    </li>
  );
}
