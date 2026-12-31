"use client";

import { useEffect, useState, type ReactNode } from "react";
import { automaticPhotos, REFRESH_MS } from "@/lib/player/automatic-photos";
import { playerPhotos } from "@/lib/player/player-photos";
import { fold } from "@/lib/text";
import type { PlayerIdentity } from "@/lib/types";
import { useLeague, usePlayer } from "@/stores/league-provider";
import { FootballImage } from "./FootballImage";
import { PlayerButton } from "./PlayerButton";
import { PosTag } from "./PosTag";
import { Shirt } from "./Shirt";

/** נטען רק אחרי שהתמונה של הליגה וכל הגיבויים הידועים נכשלו. */
function AutomaticPortrait({ player: p }: { player: PlayerIdentity }) {
  const [result, setResult] = useState({ urls: [] as string[], attempt: 0 });
  const code = p.code;
  useEffect(() => {
    if (!code || !Number.isSafeInteger(code) || code < 1) return;
    let active = true;
    const update = async () => {
      const photos = await automaticPhotos(code);
      // ייתכן שהמזהה פורסם לפני התמונה עצמה. מנסים שוב גם כשאותה כתובת חזרה.
      if (active && photos.length) setResult((prev) => ({ urls: photos, attempt: prev.attempt + 1 }));
    };
    void update();
    const timer = setInterval(update, REFRESH_MS);
    return () => { active = false; clearInterval(timer); };
  }, [code]);
  return (
    <FootballImage key={result.attempt} kind="player" alternates={result.urls}>
      <Shirt team={p.team} type={p.type} />
    </FootballImage>
  );
}

export function PlayerIcon({ player: p }: { player: PlayerIdentity }) {
  const photo = useLeague((s) => s.photos[p.id] ?? s.photos[fold(p.name)]);
  return (
    <FootballImage kind="player" code={p.code} local={photo} alternates={playerPhotos(p.code)}>
      <AutomaticPortrait key={p.code} player={p} />
    </FootballImage>
  );
}

/** שם ותפקיד, לכותרת של שורה */
export const PlayerLabel = ({ player: p }: { player: Pick<PlayerIdentity, "id" | "name" | "type"> }) => <strong><bdi>{p.name}</bdi> <PosTag type={p.type} id={p.id} /></strong>;

/** שם ותפקיד, ושורה קטנה מתחת */
export const PlayerTitle = ({ player, children }: { player: Pick<PlayerIdentity, "id" | "name" | "type">; children: ReactNode }) => <span className="who"><PlayerLabel player={player} /><small>{children}</small></span>;

/** שם של שחקן בתוך טקסט, עם הסמל לידו. name: כשהמקור קורא לו אחרת, או כשאולי הוא לא בליגה. */
export function PlayerName({ id, name, fallback }: { id: number; name?: string; fallback?: PlayerIdentity }) {
  const p = usePlayer(id) ?? fallback;
  const shown = name ?? p?.name;
  if (shown === undefined) return null;
  return <span className="named">{p && <PlayerIcon player={p} />}<bdi>{shown}</bdi>{p && <PosTag type={p.type} id={p.id} />}</span>;
}

/** שם של שחקן שפותח את הכרטיס שלו. מי שלא נמצא מוצג לפי המספר. */
export const PlayerLink = ({ id }: { id: number }) => (usePlayer(id) ? <PlayerButton id={id}><PlayerName id={id} /></PlayerButton> : <bdi>#{id}</bdi>);

/** "בספק:" ואחריו השמות */
export const PlayerNames = ({ label, ids }: { label: string; ids: number[] }) => ids.length > 0 && <p className="swap">{label}: {ids.map((id) => <PlayerLink key={id} id={id} />)}</p>;
