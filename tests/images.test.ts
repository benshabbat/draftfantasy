import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Crest } from "@/components/shared/Crest";
import { PlayerIcon, PlayerName } from "@/components/shared/PlayerIcon";
import { compose } from "@/lib/league/compose";
import { espnBadge } from "@/lib/crests";
import { demoBundle } from "@/lib/demo/demo";
import { TRANSFERS } from "@/lib/transfers/january";
import { playerPhotos } from "@/lib/player/player-photos";
import { LeagueStoreProvider } from "@/stores/league-provider";

const initial = compose(demoBundle(0), { entryId: 716077, now: "2026-12-29T20:36:00Z" });
const player = initial.players[399]!;
const icon = createElement(PlayerIcon, { player });
const crest = createElement(Crest, { team: player.team });
const render = (children: ReactNode, photos: Record<string, string> = {}) =>
  renderToStaticMarkup(createElement(LeagueStoreProvider, { initial, photos, children }));

describe("תמונות שחקנים וסמלי קבוצות", () => {
  it("מזהה שחקן ומועדון לפי הקודים הקבועים ולא לפי המספר בדראפט", () => {
    expect(render(icon)).toContain("https://resources.premierleague.com/premierleague25/photos/players/110x140/466052.png");
    expect(render(crest)).toContain("https://resources.premierleague.com/premierleague25/badges/43.svg");
  });

  it("קובץ מקומי מקבל עדיפות, קודם לפי מספר ואחר כך לפי שם", () => {
    const photos = { cherki: "/players/Cherki.png", "team:mci": "/teams/MCI.svg" };
    expect(render(icon, { ...photos, 399: "/players/399.webp" })).toContain('src="/players/399.webp"');
    expect(render(icon, photos)).toContain('src="/players/Cherki.png"');
    expect(render(crest, photos)).toContain('src="/teams/MCI.svg"');
  });

  it("תמונות חלופיות נטענות רק אחרי FPL, עם עדיפות ל-ESPN", () => {
    const nelson = { ...player, name: "Nelson", id: 24, team: "ARS", code: 200641 };
    const html = render(createElement(PlayerIcon, { player: nelson }));
    expect(html).toContain("/110x140/200641.png");
    expect(html).not.toContain("espncdn.com");
    expect(html).not.toContain("fotmob.com");
    expect(playerPhotos(nelson.code)).toEqual([
      expect.stringContaining("a.espncdn.com/combiner/i?img=/i/headshots/soccer/players/full/227794.png"),
      "https://images.fotmob.com/image_resources/playerimages/748382.png",
    ]);
  });

  it("מבדיל בין שחקנים עם אותו שם משפחה ומוותר על קוד לא מוכר", () => {
    expect(playerPhotos(445122)[0]).toContain("/282716.png"); // Jurriën Timber
    expect(playerPhotos(450063)[0]).toContain("/282230.png"); // Quinten Timber
    expect(playerPhotos(570929)[0]).toContain("/1630719.png"); // Whittaker
    expect(playerPhotos(99999999)).toEqual([]);
    expect(playerPhotos()).toEqual([]);
  });

  it("גם למועמדים שעדיין לא ב-FPL יש תמונות נפרדות", () => {
    const arrivals = TRANSFERS.filter((t) => t.dir === "in");
    const photos = arrivals.map((a) => playerPhotos(a.photos)[0]);
    expect(photos).not.toContain(undefined);
    expect(new Set(photos).size).toBe(arrivals.length);
    expect(playerPhotos(arrivals.find((a) => a.name === "Oscar Gloukh")?.photos)[0]).toContain("/325609.png");
  });

  it("מציג סמל מחוץ לליגה ונותן עדיפות לקובץ אישי גם בשם עם סימני ניקוד", () => {
    const ajax = createElement(Crest, { team: "Ajax" });
    const asse = createElement(Crest, { team: "Saint-Étienne" });
    expect(render(ajax)).toContain("a.espncdn.com/combiner/i?img=/i/teamlogos/soccer/500/139.png");
    expect(render(asse)).toContain("/178.png");
    expect(render(asse, { "team:saint-etienne": "/teams/asse.svg" })).toContain('src="/teams/asse.svg"');
  });

  it("לכל מועדון במעברים ובליגה יש סמל ייחודי גם בלי FPL", () => {
    const clubs = new Set(Object.keys(initial.teamCodes));
    for (const { from, to } of TRANSFERS) {
      clubs.add(from);
      if (to) clubs.add(to);
    }
    const logos = [...clubs].map(espnBadge);
    expect(logos).not.toContain(undefined);
    expect(new Set(logos).size).toBe(clubs.size);
    const noCodes = { ...initial, teamCodes: {} };
    const html = renderToStaticMarkup(createElement(LeagueStoreProvider, { initial: noCodes, photos: {}, children: crest }));
    expect(html).toContain("/382.png");
  });

  it("ללא מקור תמונה מוכר משתמש בחולצה ובמגן", () => {
    for (const code of [undefined, 0, -1, NaN]) {
      expect(render(createElement(PlayerIcon, { player: { ...player, code } }))).toContain('<svg class="shirt"');
    }
    expect(render(createElement(Crest, { team: "?" }))).toContain('<svg class="crest"');
  });

  it("תמונה מהחדשות זמינה גם בלי שהשחקן נטען לסגל או לחיפוש", () => {
    const fallback = { ...player, id: 9000 };
    expect(render(createElement(PlayerName, { id: fallback.id, name: fallback.name, fallback }))).toContain("/466052.png");
  });
});
