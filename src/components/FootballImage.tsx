"use client";

import { useState, type ReactNode } from "react";

const CDN = "https://resources.premierleague.com/premierleague25";

interface Props {
  kind: "player" | "club";
  code?: number;
  local?: string;
  alternate?: string;
  children: ReactNode;
}

/** קובץ אישי קודם ל-FPL, אחריו מקור חלופי אם קיים ולבסוף האיור. */
export function FootballImage({ kind, code, local, alternate, children }: Props) {
  const [failed, setFailed] = useState<string[]>([]);
  const player = kind === "player";
  const remote = code && Number.isSafeInteger(code) && code > 0
    ? player ? `${CDN}/photos/players/110x140/${code}.png` : `${CDN}/badges/${code}.svg`
    : undefined;
  const src = [local, remote, alternate].find((url) => url && !failed.includes(url));
  if (!src) return children;

  const fail = () => setFailed((prev) => prev.includes(src) ? prev : [...prev, src]);
  // תמונה מה-HTML הראשוני עלולה להיכשל עוד לפני ש-React חיבר את onError.
  function checkImage(img: HTMLImageElement | null) {
    if (img?.complete && img.naturalWidth === 0) fail();
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- תמונות קטנות בגודל קבוע מהשרת של הליגה או מקובץ אישי
    <img key={src} ref={checkImage} className={player ? "shirt photo" : "crest"} src={src} alt=""
      loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={fail} />
  );
}
