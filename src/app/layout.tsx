import type { Metadata, Viewport } from "next";
import { Fraunces, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["SOFT", "opsz"] });
const mono = JetBrains_Mono({ variable: "--font-mono-face", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "TeaTrace | Proof of origin for Ceylon tea and spices", template: "%s | TeaTrace" },
  description:
    "TeaTrace records every step of a Ceylon tea or spice batch, from estate to export, and anchors it on Cardano. Buyers scan a QR code to prove it is genuine.",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#143226",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${fraunces.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
