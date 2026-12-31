import type { Metadata, Viewport } from "next";
import { Kalam, Rozha_One, Schibsted_Grotesk } from "next/font/google";
import { App } from "@/components/App";
import "./globals.css";

const display = Rozha_One({ weight: "400", subsets: ["latin"], variable: "--font-display-face" });
const body = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-body-face" });
const hand = Kalam({ weight: "400", subsets: ["latin"], variable: "--font-hand-face", preload: false });

export const metadata: Metadata = {
  title: "Misi Terakhir 2026",
  description: "One last mission before the year becomes a memory.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1f4a3f",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${hand.variable}`}>
      <body>
        <App>{children}</App>
      </body>
    </html>
  );
}
