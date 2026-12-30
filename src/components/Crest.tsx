"use client";

import type { ReactNode } from "react";
import { crestOf, espnBadge, managerColor, type Pattern } from "@/lib/crests";
import { fold } from "@/lib/text";
import { useLeague } from "@/stores/league-provider";
import { FootballImage } from "./FootballImage";

const SHIELD = "M24 1.5c7 4 14 5.5 21.5 5.5v21c0 13.5-8.5 21.5-21.5 26.5C11 49.5 2.5 41.5 2.5 28V7C10 7 17 5.5 24 1.5z";

const ART: Record<Pattern, ReactNode> = {
  plain: null,
  stripes: <path d="M9.5 0h6v56h-6zM21 0h6v56h-6zM32.5 0h6v56h-6z" />,
  hoops: <path d="M0 13h48v7H0zM0 27h48v7H0zM0 41h48v7H0z" />,
  half: <path d="M24 0h24v56H24z" />,
  sash: <path d="M0 40 40 0h14L0 54z" />,
  chevron: <path d="M0 42 24 22l24 20v12L24 34 0 54z" />,
  cross: <path d="M19 0h10v19h19v10H29v27H19V29H0V19h19z" />,
  quarters: <path d="M24 0h24v26H24zM0 26h24v30H0z" />,
  band: <path d="M0 20h48v13H0z" />,
  peak: <path d="M0 0h48v11L24 30 0 11z" />,
};

export function Crest({ team }: { team: string }) {
  const own = useLeague((s) => s.photos[`team:${fold(team)}`]);
  const code = useLeague((s) => s.data?.teamCodes?.[team]);
  return (
    <FootballImage kind="club" code={code} local={own} alternates={[espnBadge(team)]}>
      <Shield team={team} />
    </FootballImage>
  );
}

function Shield({ team }: { team: string }) {
  const { a, b, pattern } = crestOf(team);
  return (
    <svg className="crest" viewBox="0 0 48 56" aria-hidden>
      <path d={SHIELD} fill={a} />
      <g clipPath="url(#crest-shape)" fill={b}>{ART[pattern]}</g>
      <path d={SHIELD} fill="url(#crest-light)" />
      <path d={SHIELD} fill="none" stroke="#14264d" strokeWidth="3" strokeLinejoin="round" />
      <path d="M24 5.5c6 3.2 11.7 4.7 18 5V28c0 11.5-7 18.3-18 23" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.5" />
    </svg>
  );
}

/** שם או קיצור של קבוצה עם הסמל לידו */
export function TeamName({ team, name }: { team: string; name?: string }) {
  return <span className="named"><Crest team={team} /><bdi>{name ?? team}</bdi></span>;
}

/** סמל של קבוצת דראפט: עיגול בצבע קבוע עם שתי האותיות הראשונות של המנג'ר */
export function ManagerBadge({ entryId }: { entryId: number }) {
  const name = useLeague((s) => s.data?.managers[entryId]?.manager ?? "");
  const index = useLeague((s) => Object.keys(s.data?.managers ?? {}).indexOf(String(entryId)));
  const isMe = useLeague((s) => s.data?.managers[entryId]?.isMe ?? false);
  const letters = name.slice(0, 2);
  return (
    <span className="mbadge" data-me={isMe || undefined} style={isMe ? undefined : { background: managerColor(Math.max(0, index)) }} aria-hidden dir="ltr">
      {letters.charAt(0).toUpperCase() + letters.slice(1).toLowerCase()}
    </span>
  );
}

export function CrestDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
      <defs>
        <clipPath id="crest-shape"><path d={SHIELD} /></clipPath>
        <linearGradient id="crest-light" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".3" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".28" />
        </linearGradient>
      </defs>
    </svg>
  );
}
