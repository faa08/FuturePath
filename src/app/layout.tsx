import type { Metadata, Viewport } from "next";
import { Outfit, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-brand",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
});

const outfit = Outfit({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "FUTUREPATH — Kenali Potensimu. Rancang Masa Depanmu.",
  description:
    "Platform eksplorasi potensi diri dan karier interaktif berbasis AI untuk remaja usia 15–19 tahun. Petakan skill, tantang hipotesis AI, dan simulasikan jalur masa depanmu.",
};

export const viewport: Viewport = {
  themeColor: "#123C35",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${plusJakartaSans.variable} ${outfit.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-fp-ivory text-fp-emerald-deep font-sans selection:bg-fp-gold/30 selection:text-fp-emerald-deep">
        {children}
      </body>
    </html>
  );
}
