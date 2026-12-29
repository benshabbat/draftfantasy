import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/karantina/400.css";
import "@fontsource/karantina/700.css";
import "@fontsource-variable/assistant/index.css";
import "./globals.css";
import { Header } from "@/components/Header";
import { LiveProvider } from "@/components/LiveProvider";
import { PlayerSheet } from "@/components/PlayerSheet";
import { Toasts } from "@/components/Toasts";

export const metadata: Metadata = {
  title: "מרכז המשחקים של הליגה",
  description: "לייב, יריבים וחדשות מעברים לליגת FPL Draft",
};
export const viewport: Viewport = { themeColor: "#12323b", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="he" dir="rtl">
      <body>
        <LiveProvider>
          <Header />
          <main>{children}</main>
          <PlayerSheet />
          <Toasts />
        </LiveProvider>
      </body>
    </html>
  );
}
