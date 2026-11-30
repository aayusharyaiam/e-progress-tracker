import Link from "next/link";
import Image from "next/image";
import preview from "./assets/color-study-preview.webp";

export function ProductPreview() {
  return (
    <div className="product-preview" aria-label="Sample course workspace">
      <div className="preview-sidebar">
        <strong><span className="brand-mark">▶</span> E-Progress</strong>
        <span className="preview-active">All courses</span>
        <span>Add course</span>
        <span>How it works</span>
      </div>
      <div className="preview-body">
        <div className="preview-title"><strong>Introduction to design</strong><span>Sample course</span></div>
        <div className="preview-player">
          <Image src={preview} alt="" fill sizes="(max-width: 52rem) 80vw, 420px" unoptimized />
          <div className="preview-player-caption"><span aria-hidden="true">▶</span><strong>Working with color</strong></div>
        </div>
        <div className="preview-stat"><span className="preview-pie" aria-hidden="true" /><strong>Course progress</strong><span>2 of 5 complete</span></div>
        <div className="preview-lesson"><span className="preview-thumbnail" aria-hidden="true">▶</span><strong>Working with color</strong><span>In progress</span></div>
        <div className="preview-lesson"><span className="preview-thumbnail" aria-hidden="true">▶</span><strong>Type and layout</strong><span>Up next</span></div>
      </div>
    </div>
  );
}

export function Guide({ authenticated = false }: { authenticated?: boolean }) {
  const Heading = authenticated ? "h1" : "h2";
  const StepHeading = authenticated ? "h2" : "h3";
  const steps = [
    ["Add a course", "Paste a YouTube playlist or a single lecture link to save it to your library."],
    ["Watch a lesson", "Open the course and play the video here. Supported videos save your place as you watch."],
    ["Pick up where you left off", "Open your library to resume, or use the course dashboard to choose an unfinished lesson."],
  ];
  return (
    <section id="how-it-works" className={authenticated ? "guide-page" : "landing-guide"}>
      <div className="guide-heading">
        <Heading className={authenticated ? "page-title" : "landing-section-title"}>How it works</Heading>
        {authenticated && <Link href="/add-course" className="action">Add a course</Link>}
      </div>
      <div className="guide-grid">
        <ol className="guide-steps">{steps.map(([title, detail], index) => (
          <li key={title}><span aria-hidden="true">{index + 1}</span><div><StepHeading>{title}</StepHeading><p>{detail}</p></div></li>
        ))}</ol>
        {authenticated && <ProductPreview />}
      </div>
    </section>
  );
}
