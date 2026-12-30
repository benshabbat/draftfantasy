import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Crest } from "@/components/Crest";
import { PlayerIcon, PlayerName } from "@/components/PlayerIcon";
import { compose } from "@/lib/compose";
import { demoBundle } from "@/lib/demo";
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

  it("ללא קוד תקין משתמש בחולצה ובמגן", () => {
    for (const code of [undefined, 0, -1, NaN]) {
      expect(render(createElement(PlayerIcon, { player: { ...player, code } }))).toContain('<svg class="shirt"');
    }
    expect(render(createElement(Crest, { team: "Ajax" }))).toContain('<svg class="crest"');
  });

  it("תמונה מהחדשות זמינה גם בלי שהשחקן נטען לסגל או לחיפוש", () => {
    const fallback = { ...player, id: 9000 };
    expect(render(createElement(PlayerName, { id: fallback.id, name: fallback.name, fallback }))).toContain("/466052.png");
  });
});
