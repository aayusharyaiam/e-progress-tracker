import type { Metadata } from "next";
import "./styles.css";
import { SignIn } from "./sign-in";

export const metadata: Metadata = {
  title: "E-Progress Tracker",
  description: "Keep your place in YouTube courses and standalone lectures.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><SignIn estimates={process.env.YOUTUBE_DERIVED_METRICS_APPROVED === "true"} />{children}</body></html>;
}
