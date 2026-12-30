"use client";

import { fold } from "@/lib/text";
import type { PlayerLive } from "@/lib/types";
import { useLeague, usePlayer } from "@/stores/league-provider";
import { PosTag } from "./PosTag";
import { Shirt } from "./Shirt";

/** הסמל של שחקן: תמונה אישית אם יש כזו ב-public/players, אחרת החולצה של הקבוצה */
export function PlayerIcon({ player: p }: { player: Pick<PlayerLive, "id" | "name" | "team" | "type"> }) {
  const photo = useLeague((s) => s.photos[p.id] ?? s.photos[fold(p.name)]);
  // eslint-disable-next-line @next/next/no-img-element -- קובץ מקומי של המשתמש, בלי צורך באופטימיזציה
  return photo ? <img className="shirt photo" src={photo} alt="" loading="lazy" decoding="async" /> : <Shirt team={p.team} type={p.type} />;
}

/** שם של שחקן בתוך טקסט, עם הסמל לידו */
export function PlayerName({ id, name }: { id: number; name: string }) {
  const p = usePlayer(id);
  return <span className="named">{p && <PlayerIcon player={p} />}<bdi>{name}</bdi>{p && <PosTag type={p.type} />}</span>;
}
