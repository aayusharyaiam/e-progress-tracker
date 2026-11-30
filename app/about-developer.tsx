import Link from "next/link";
import { developerName } from "./navigation";

export function AboutDeveloper({ signedIn = false }: { signedIn?: boolean }) {
  const guide = signedIn ? "/how-it-works" : "/#how-it-works";
  return (
    <article className="about-developer">
      <header className="developer-heading">
        <div className="developer-mark" aria-hidden="true">AA</div>
        <div>
          <h1 className="page-title">About the developer</h1>
          <p>{developerName}</p>
        </div>
      </header>
      <section className="developer-story" aria-labelledby="developer-story-title">
        <h2 id="developer-story-title">Why I built E-Progress Tracker</h2>
        <p>I built this app for people who study through YouTube playlists and long lectures. When you come back to a course, you should be able to continue studying without searching for the right lesson or scrubbing through the video to find your place.</p>
        <p>The app keeps your courses, bookmarks, and completed lessons together so you can see what’s left and pick up on another device.</p>
        <Link href={guide} className="action">See how it works</Link>
      </section>
    </article>
  );
}
