import Image from "next/image";
import Link from "next/link";
import portrait from "./assets/aayush-arya.jpg";
import { developer } from "../lib/developer";
import { DeveloperContact } from "./developer-contact";

export function AboutDeveloper({ signedIn = false }: { signedIn?: boolean }) {
  const guide = signedIn ? "/how-it-works" : "/#how-it-works";
  return (
    <article className="about-developer">
      <header className="developer-heading">
        <Image src={portrait} alt={developer.name} className="developer-portrait" sizes="(max-width: 428px) 96px, 140px" />
        <div>
          <h1 className="page-title">About the developer</h1>
          <p className="developer-name">{developer.name}</p>
          <p className="developer-role">{developer.role} · {developer.location}</p>
          <div className="developer-links">
            <a className="secondary" href={developer.portfolio} target="_blank" rel="noreferrer">Work portfolio</a>
            <a className="text-link" href="#message-me">Message me</a>
          </div>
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
