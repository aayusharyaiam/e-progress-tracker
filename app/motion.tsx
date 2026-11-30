"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";

export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const scope = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const motion = gsap.matchMedia();
    motion.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(scope.current, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.28, ease: "power2.out", clearProps: "opacity,transform" });
    });
    return () => { motion.revert(); };
  }, []);

  return <div ref={scope} className={className}>{children}</div>;
}
