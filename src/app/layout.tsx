import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppNav } from "@/components/app-nav";

export const metadata: Metadata = {
  title: "Civil Service Eligibility Suite | Adaptive Reviewer & Exam Terminal",
  description:
    "Prepare for the Philippine Civil Service Examination with timed 10-item sprints, 50-item proportional mocks, Leitner flashcards, and 80% benchmark analytics.",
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
        <AppNav />
        {/* Main Content Canvas shifted right on Desktop to accommodate the Left Sidebar */}
        <div className="md:pl-64 lg:pl-72 flex flex-col min-h-screen">
          <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 lg:p-8 pb-24 md:pb-12">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
