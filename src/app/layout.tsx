import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ruang Latihan TI — Mentor & AI Feedback",
  description:
    "Platform latihan dan evaluasi bertahap Teknik Informatika dengan umpan balik Gemini AI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}