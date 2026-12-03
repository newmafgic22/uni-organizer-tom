import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";
import { OfflineHinweis } from "@/components/Offline";
import { BegriffVorschau } from "@/components/BegriffVorschau";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "Uni-Organizer",
  description: "Toms Uni-Organizer: Kalender, Klausuren, Lernmaterial",
  appleWebApp: { capable: true, title: "Uni-Organizer", statusBarStyle: "default", startupImage: startbilder() },
};

/** Startbilder für die gängigen iPhones und iPads (Breite x Höhe in CSS-Pixeln, Pixeldichte) */
function startbilder() {
  const geraete: [number, number, number][] = [
    [430, 932, 3], [393, 852, 3], [390, 844, 3], [428, 926, 3], [414, 896, 3], [414, 896, 2], [375, 812, 3], [375, 667, 2],
    [1024, 1366, 2], [834, 1194, 2], [820, 1180, 2], [810, 1080, 2], [768, 1024, 2], [744, 1133, 2],
  ];
  return geraete.flatMap(([w, h, d]) =>
    (["portrait", "landscape"] as const).map((o) => {
      const [bw, bh] = o === "portrait" ? [w * d, h * d] : [h * d, w * d];
      return {
        url: `/startbild?w=${bw}&h=${bh}`,
        media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${d}) and (orientation: ${o})`,
      };
    }),
  );
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7f9" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1017" },
  ],
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem("uni-theme");if(t)document.documentElement.dataset.theme=t}catch(e){}` }} />
      </head>
      <body className="antialiased min-h-dvh">
        <OfflineHinweis />
        {children}
        <BegriffVorschau />
      </body>
    </html>
  );
}
