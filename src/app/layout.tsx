import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import {
  interFont,
  playfairDisplayFont,
  oswaldFont,
  spaceMonoFont,
  permanentMarkerFont,
} from "../lib/fonts";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RunType",
  description: "Turn your running route into typographic art",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${interFont.variable} ${playfairDisplayFont.variable} ${oswaldFont.variable} ${spaceMonoFont.variable} ${permanentMarkerFont.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
