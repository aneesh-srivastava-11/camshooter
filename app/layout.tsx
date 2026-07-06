import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#0A0A0F",
};

export const metadata: Metadata = {
  title: "CamShooter — Gesture-Controlled Aim Trainer",
  description:
    "A browser-based aim trainer where you aim with your finger and shoot with your thumb using real-time webcam hand tracking. No mouse, no keyboard — just your hands.",
  keywords: ["aim trainer", "hand tracking", "webcam", "gesture control", "mediapipe", "game"],
  authors: [{ name: "CamShooter" }],
  openGraph: {
    title: "CamShooter — Gesture-Controlled Aim Trainer",
    description: "Aim with your finger. Shoot with your thumb.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} font-sans antialiased bg-[#0A0A0F] text-white`}>
        {children}
      </body>
    </html>
  );
}
