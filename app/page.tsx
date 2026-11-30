import Link from "next/link";
import { SignIn } from "./sign-in";

export default function Home() {
  return (
    <main className="mx-auto max-w-7xl px-5 pb-16 sm:px-8">
      <header className="site-header">
        <Link href="/" className="wordmark">
          <span className="brand-mark" aria-hidden="true">▶</span>
          E-Progress Tracker
        </Link>
        <a className="header-link" href="#account">Study workspace</a>
      </header>
      <SignIn estimates={process.env.YOUTUBE_DERIVED_METRICS_APPROVED === "true"} />
    </main>
  );
}
