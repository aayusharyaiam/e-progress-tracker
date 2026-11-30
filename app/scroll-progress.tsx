"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { pageScrollPercent } from "../lib/scroll-progress";

export function ScrollProgress() {
  const path = usePathname();
  const track = useRef<HTMLProgressElement>(null);

  useEffect(() => {
    const element = track.current;
    const root = document.scrollingElement;
    if (!element || !root) return;

    let frame: number | undefined;
    const measure = () => {
      frame = undefined;
      const percent = pageScrollPercent(root.scrollTop, root.scrollHeight, window.innerHeight);
      element.hidden = percent === null;
      if (percent !== null && element.value !== percent) element.value = percent;
    };
    const schedule = () => { frame ??= requestAnimationFrame(measure); };
    const resize = new ResizeObserver(schedule);
    resize.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("pageshow", schedule);
    schedule();
    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("pageshow", schedule);
    };
  }, [path]);

  return <progress className="page-scroll-progress" aria-label="Page scroll progress" ref={track} max={100} value={0} hidden />;
}
