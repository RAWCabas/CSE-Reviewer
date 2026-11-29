import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthShell } from "@/components/auth-shell";

export const metadata: Metadata = {
  title: "Civil Service Exam Reviewer | Study Feed, Flashcards & Practice Exams",
  description:
    "Prepare for the Philippine Civil Service Examination with plain-language study cards, flashcards, and timed practice exams.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "CSE Suite",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b1d18",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground antialiased">
        <AuthShell>{children}</AuthShell>
      </body>
    </html>
  );
}
