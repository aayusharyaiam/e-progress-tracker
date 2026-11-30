"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { developer } from "../lib/developer";
import { useEffect, useId, useState, type ReactNode } from "react";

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

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="secondary back-link">{children}</Link>;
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
    const mobile = window.matchMedia("(max-width: 52rem)");
    const closeOnDesktop = (event: MediaQueryListEvent) => { if (!event.matches) setOpenedFor(null); };
    window.addEventListener("keydown", handleEscape);
    mobile.addEventListener("change", closeOnDesktop);
    return () => {
      window.removeEventListener("keydown", handleEscape);
      mobile.removeEventListener("change", closeOnDesktop);
    };
  }, [open, toggleId]);

  return { open, toggleId, toggle: () => setOpenedFor(open ? null : pathname), close: () => setOpenedFor(null) };
}

function PublicHeader({ menu }: { menu: ReturnType<typeof useResponsiveMenu> }) {
  const pathname = usePathname();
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

export function PublicLayout({ children, about = false }: { children: ReactNode; about?: boolean }) {
  const menu = useResponsiveMenu();
  return (
    <div className={about ? "landing public-about" : "landing"}>
      <PublicHeader menu={menu} />
      <div className="public-content" inert={menu.open}>
        {children}
        <SiteFooter />
      </div>
    </div>
  );
}

export function SiteFooter({ signedIn = false }: { signedIn?: boolean }) {
  const links = signedIn ? workspaceLinks : publicLinks;
  return (
    <footer className="site-footer">
      <div className="footer-identity">
        <Brand href={signedIn ? "/courses" : "/"} />
        <p>Built by {developer.name}</p>
      </div>
      <nav aria-label="Footer navigation">
        {links.map(({ href, title }) => <Link key={href} href={href}>{title}</Link>)}
        <a href="#page-top">Back to top</a>
      </nav>
    </footer>
  );
}
