import type { Metadata } from "next";
import "./styles.css";

export const metadata: Metadata = {
  title: "E-Progress Tracker",
  description: "Keep your place in YouTube courses and standalone lectures.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
