import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { Suspense, ViewTransition, type ReactNode } from "react";
import "@fontsource/ibm-plex-sans-hebrew/400.css";
import "@fontsource/ibm-plex-sans-hebrew/500.css";
import "@fontsource/ibm-plex-sans-hebrew/700.css";
import "./globals.css";
import { Compare } from "@/components/player/Compare";
import { Header } from "@/components/layout/Header";
import { LeagueEffects } from "@/components/layout/LeagueEffects";
import { PlayerSheet } from "@/components/player/PlayerSheet";
import { Loading, Ready } from "@/components/shared/Ready";
import { Search } from "@/components/layout/Search";
import { Toasts } from "@/components/layout/Toasts";
import { CrestDefs } from "@/components/shared/Crest";
import { ShirtDefs } from "@/components/shared/Shirt";
import { getLiveState } from "@/lib/server/fpl";
import { DEFAULT_THEME, themeScript } from "@/lib/themes";
import { getPhotos } from "@/lib/server/photos";
import { LeagueStoreProvider } from "@/stores/league-provider";

export const metadata: Metadata = {
  title: "מרכז המשחקים של הליגה",
  description: "לייב, יריבים וחדשות מעברים לליגת FPL Draft",
};
export const viewport: Viewport = { themeColor: "#ffd02e", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="he" dir="rtl" data-scroll-behavior="smooth" data-theme={DEFAULT_THEME} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>
        <Suspense fallback={<main><Loading /></main>}>
          <League>{children}</League>
        </Suspense>
      </body>
    </html>
  );
}

/** הנתונים הראשונים מגיעים מהשרת יחד עם הדף, ומשם ה-store בדפדפן ממשיך לרענן. */
async function League({ children }: { children: ReactNode }) {
  await connection();
  const [initial, photos] = await Promise.all([
    getLiveState().catch((err: unknown) => {
      console.error("[live]", err);
      return null;
    }),
    getPhotos(),
  ]);
  return (
    <LeagueStoreProvider initial={initial} photos={photos}>
      <ShirtDefs />
      <CrestDefs />
      <LeagueEffects />
      <Header />
      <main><ViewTransition><Ready>{children}</Ready></ViewTransition></main>
      <Compare />
      <PlayerSheet />
      <Search />
      <Toasts />
    </LeagueStoreProvider>
  );
}
