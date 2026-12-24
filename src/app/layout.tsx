import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Quiz TI AI — AI-Powered Quiz Workspace",
  description: "Platform kuis dan penilaian otomatis berbasis AI.",
  icons: {
    icon: "/logo-quiz.png",
    apple: "/logo-quiz.png",
  },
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