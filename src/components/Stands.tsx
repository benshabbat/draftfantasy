"use client";

import { useState } from "react";

/** מחולל קבוע, כדי שהשרת והדפדפן יציירו אותו קהל */
function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

const TILE = { w: 176, h: 84, cols: 16, rows: 6 };
const crowd = (() => {
  const rnd = seeded(7);
  return Array.from({ length: TILE.cols * TILE.rows }, (_, i) => {
    const row = Math.floor(i / TILE.cols);
    const step = TILE.w / TILE.cols;
    return {
      x: +((i % TILE.cols) * step + (row % 2 ? step / 2 : 0) + rnd() * 2.4 + 2).toFixed(1),
      y: +(row * (TILE.h / TILE.rows) + 8 + rnd() * 2).toFixed(1),
      tint: Math.floor(rnd() * 6),
    };
  });
})();

type Tone = "mine" | "rival";

/** היציעים: הצד שלי בצבע שלי, הצד של היריב בצבע שלו. הקהל קופץ כשהניקוד של הצד שלו עולה. */
export function Stands({ mine, rival }: { mine: number; rival: number }) {
  return (
    <svg className="stands-art" viewBox="0 0 1200 230" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <defs>
        {(["mine", "rival"] as const).map((t) => (
          <pattern key={t} id={`crowd-${t}`} data-side={t} width={TILE.w} height={TILE.h} patternUnits="userSpaceOnUse">
            {crowd.map((c, i) => (
              <g key={i} className={`fan t${c.tint}`}><circle cx={c.x} cy={c.y - 4.6} r="2.6" /><path d={`M${c.x - 4} ${c.y + 5}q0-6.5 4-6.5t4 6.5z`} /></g>
            ))}
          </pattern>
        ))}
        <linearGradient id="roof-shade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity=".34" /><stop offset="1" stopColor="#000" stopOpacity="0" /></linearGradient>
        <radialGradient id="flood"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset=".25" stopColor="#fff" stopOpacity=".4" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
      </defs>

      <g className="clouds"><path d="M150 40q8-20 30-14 12-20 34-8 22-6 26 14 16 0 16 12H140q-2-4 10-4zM880 30q10-18 30-10 16-16 34-2 18-2 20 12h-90z" /></g>
      <path className="stand-wall" d="M0 74Q600 22 1200 74V230H0z" />
      <Side tone="mine" score={mine} upper="M600 48Q920 49 1200 86V132Q920 104 600 104z" lower="M600 118Q920 118 1200 146V230H600z" />
      <Side tone="rival" score={rival} upper="M600 48Q280 49 0 86V132Q280 104 600 104z" lower="M600 118Q280 118 0 146V230H600z" />
      <path className="stand-rail" d="M0 139Q600 83 1200 139" />
      <path d="M0 66Q600 14 1200 66V112Q600 62 0 112z" fill="url(#roof-shade)" />
      <path className="roof" d="M0 52Q600-2 1200 52V74Q600 22 0 74z" />
      <path className="roof-edge" d="M0 74Q600 22 1200 74" />
      {[90, 330, 600, 870, 1110].map((x) => {
        const y = 73 - 26 * (1 - ((x - 600) / 600) ** 2);
        return <circle key={x} className="flood" cx={x} cy={y} r="30" fill="url(#flood)" />;
      })}
    </svg>
  );
}

function Side({ tone, score, upper, lower }: { tone: Tone; score: number; upper: string; lower: string }) {
  const [first] = useState(score);
  return (
    <g data-side={tone}>
      <path className="seats" d={upper} /><path className="seats" d={lower} />
      <g key={score} className={score > first ? "cheer" : undefined}>
        <path d={upper} fill={`url(#crowd-${tone})`} /><path d={lower} fill={`url(#crowd-${tone})`} />
      </g>
    </g>
  );
}
