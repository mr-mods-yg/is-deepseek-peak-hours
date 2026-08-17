import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#09090b",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://is-deepseek-peak-hours.vercel.app"),
  title: "Is DeepSeek Peak Hours? | Real-time Status & Countdown",
  description:
    "Check if DeepSeek peak hours (01:00-04:00 & 06:00-10:00 UTC) are currently active with a live countdown.",
  keywords: [
    "DeepSeek",
    "DeepSeek peak hours",
    "DeepSeek status",
    "DeepSeek API off-peak discount",
    "DeepSeek peak time",
  ],
  authors: [{ name: "Yash Garg", url: "https://mrmods.vercel.app" }],
  alternates: {
    canonical: "https://is-deepseek-peak-hours.vercel.app/",
  },
  openGraph: {
    title: "Is DeepSeek Peak Hours? | Real-time Status & Countdown",
    description:
      "Check if DeepSeek peak hours (01:00-04:00 & 06:00-10:00 UTC) are currently active with a live countdown.",
    url: "https://is-deepseek-peak-hours.vercel.app/",
    siteName: "is-deepseek-peak-hours.vercel.app",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Is DeepSeek Peak Hours? | Real-time Status & Countdown",
    description:
      "Check if DeepSeek peak hours (01:00-04:00 & 06:00-10:00 UTC) are currently active with a live countdown.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100 font-sans selection:bg-zinc-800 selection:text-zinc-100">
        {children}
      </body>
    </html>
  );
}
