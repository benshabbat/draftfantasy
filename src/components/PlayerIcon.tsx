"use client";

import { playerPhotos } from "@/lib/player-photos";
import { fold } from "@/lib/text";
import type { PlayerIdentity } from "@/lib/types";
import { useLeague, usePlayer } from "@/stores/league-provider";
import { FootballImage } from "./FootballImage";
import { PosTag } from "./PosTag";
import { Shirt } from "./Shirt";

export function PlayerIcon({ player: p }: { player: PlayerIdentity }) {
  const photo = useLeague((s) => s.photos[p.id] ?? s.photos[fold(p.name)]);
  return (
    <FootballImage kind="player" code={p.code} local={photo} alternates={playerPhotos(p.code)}>
      <Shirt team={p.team} type={p.type} />
    </FootballImage>
  );
}

/** שם ותפקיד, לכותרת של שורה */
export const PlayerLabel = ({ player: p }: { player: Pick<PlayerIdentity, "name" | "type"> }) => <strong><bdi>{p.name}</bdi> <PosTag type={p.type} /></strong>;

/** שם של שחקן בתוך טקסט, עם הסמל לידו */
export function PlayerName({ id, name, fallback }: { id: number; name: string; fallback?: PlayerIdentity }) {
  const p = usePlayer(id) ?? fallback;
  return <span className="named">{p && <PlayerIcon player={p} />}<bdi>{name}</bdi>{p && <PosTag type={p.type} />}</span>;
}
