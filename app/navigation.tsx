"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";

export const aboutPath = "/about";

export const workspaceLinks = [
  { href: "/courses", title: "All courses", symbol: "▤", page: "library" },
  { href: "/add-course", title: "Add course", symbol: "+", page: "add" },
  { href: "/how-it-works", title: "How it works", symbol: "?", page: "guide" },
  { href: aboutPath, title: "About the developer", symbol: "◎", page: "about" },
] as const;

const publicLinks = [
  { href: "/#how-it-works", title: "How it works" },
  { href: aboutPath, title: "About the developer" },
] as const;

export function Brand({ href = "/", onClick }: { href?: string; onClick?: () => void }) {
  return <Link className="wordmark" href={href} onClick={onClick}><span className="brand-mark" aria-hidden="true">▶</span>E-Progress Tracker</Link>;
}

export function useResponsiveMenu() {
  const pathname = usePathname();
  const [openedFor, setOpenedFor] = useState<string | null>(null);
  const toggleId = useId();
  const open = openedFor === pathname;

  useEffect(() => {
    if (!open) return;
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpenedFor(null);
      document.getElementById(toggleId)?.focus();
    }
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [open, toggleId]);

  return { open, toggleId, toggle: () => setOpenedFor(open ? null : pathname), close: () => setOpenedFor(null) };
}

export function PublicHeader() {
  const pathname = usePathname();
  const menu = useResponsiveMenu();
  return (
    <header className="landing-header">
      <Brand onClick={menu.close} />
      <button id={menu.toggleId} className="menu-toggle public-menu-toggle" type="button"
        aria-label={menu.open ? "Close menu" : "Open menu"} aria-expanded={menu.open}
        aria-controls="public-navigation" onClick={menu.toggle}>
        <span aria-hidden="true">{menu.open ? "×" : "☰"}</span>
      </button>
      <nav id="public-navigation" aria-label="Main navigation" data-open={menu.open}>
        {publicLinks.map(({ href, title }) => <Link key={href} href={href} onClick={menu.close}
          aria-current={pathname === href ? "page" : undefined}>{title}</Link>)}
        <Link href="/#sign-in" className="secondary" onClick={menu.close}>Sign in</Link>
      </nav>
    </header>
  );
}

export const developerName = "Aayush Arya";

export function SiteFooter({ signedIn = false }: { signedIn?: boolean }) {
  const links = signedIn ? workspaceLinks : publicLinks;
  return (
    <footer className="site-footer">
      <div className="footer-identity">
        <Brand href={signedIn ? "/courses" : "/"} />
        <p>Built by {developerName}</p>
      </div>
      <nav aria-label="Footer navigation">
        {links.map(({ href, title }) => <Link key={href} href={href}>{title}</Link>)}
      </nav>
    </footer>
  );
}
