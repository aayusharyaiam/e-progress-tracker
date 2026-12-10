import Link from "next/link";
import { developer } from "../lib/developer";
import { DeveloperContact } from "./developer-contact";

export function AboutDeveloper({ signedIn = false }: { signedIn?: boolean }) {
  const guide = signedIn ? "/how-it-works" : "/#how-it-works";
  return (
    <article className="about-developer">
      <header className="developer-heading">
        <div>
          <h1 className="page-title">About the developer</h1>
          <p className="developer-name">{developer.name}</p>
          <p className="developer-role">{developer.role} · {developer.location}</p>
          <div className="developer-links">
            <a className="secondary" href={developer.portfolio} target="_blank" rel="noreferrer">Work portfolio</a>
            <a className="text-link" href="#message-me">Message me</a>
          </div>
          <div className="support-links">
            <a href="https://ko-fi.com/M7W22C5JNI" target="_blank" rel="noreferrer">
              <img src="https://img.shields.io/badge/Ko--fi-FF5E5B?style=for-the-badge&logo=kofi&logoColor=white" alt="Support me on Ko-fi" height={36} />
            </a>
            <a href="https://buymeacoffee.com/aayusharyaiam" target="_blank" rel="noreferrer">
              <img src="https://img.shields.io/badge/Buy_Me_a_Coffee-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black" alt="Buy me a coffee" height={36} />
            </a>
          </div>
          <iframe className="sponsor-card" src="https://github.com/sponsors/aayusharyaiam/card" title="Sponsor aayusharyaiam" height={225} width={600} />
        </div>
      </header>
      <section className="developer-story" aria-labelledby="developer-story-title">
        <h2 id="developer-story-title">Why I built E-Progress Tracker</h2>
        <p>I build interactive web experiences, from the interface to the backend. I built this app for people who study through YouTube playlists and long lectures and want to get back to the right lesson and timestamp quickly.</p>
        <p>The app keeps your courses, bookmarks, and completed lessons together so you can see what’s left and pick up on another device.</p>
        <Link href={guide} className="action">See how it works</Link>
      </section>
      <DeveloperContact />
    </article>
  );
}
