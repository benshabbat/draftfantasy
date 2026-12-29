import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import "@fontsource/karantina/400.css";
import "@fontsource/karantina/700.css";
import "@fontsource-variable/assistant/index.css";
import "./globals.css";
import { Header } from "@/components/Header";
import { LeagueEffects } from "@/components/LeagueEffects";
import { PlayerSheet } from "@/components/PlayerSheet";
import { Loading } from "@/components/Ready";
import { Toasts } from "@/components/Toasts";
import { getLiveState } from "@/lib/fpl";
import { LeagueStoreProvider } from "@/stores/league-provider";

export const metadata: Metadata = {
  title: "מרכז המשחקים של הליגה",
  description: "לייב, יריבים וחדשות מעברים לליגת FPL Draft",
};
export const viewport: Viewport = { themeColor: "#12323b", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="he" dir="rtl" data-scroll-behavior="smooth">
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
  const initial = await getLiveState().catch((err: unknown) => {
    console.error("[live]", err);
    return null;
  });
  return (
    <LeagueStoreProvider initial={initial}>
      <LeagueEffects />
      <Header />
      <main>{children}</main>
      <PlayerSheet />
      <Toasts />
    </LeagueStoreProvider>
  );
}
