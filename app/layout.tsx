import type { Metadata } from "next";
import localFont from "next/font/local";
import "./styles.css";
import { SignIn } from "./sign-in";
import { ScrollProgress } from "./scroll-progress";

const display = localFont({ src: "./fonts/outfit.woff2", weight: "100 900", variable: "--font-display", display: "swap" });
const body = localFont({
  src: [
    { path: "./fonts/dm-sans-400.ttf", weight: "400" },
    { path: "./fonts/dm-sans-500.ttf", weight: "500" },
    { path: "./fonts/dm-sans-700.ttf", weight: "700" },
  ],
  variable: "--font-body",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "E-Progress Tracker",
  description: "Keep your place in YouTube courses and standalone lectures.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body id="page-top">
        <a href="#main-content" className="skip-link">Skip to content</a>
        <ScrollProgress />
        <SignIn estimates={process.env.YOUTUBE_DERIVED_METRICS_APPROVED === "true"} />
        {children}
      </body>
    </html>
  );
}
