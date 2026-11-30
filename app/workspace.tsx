"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { Library } from "./library";
import { Guide } from "./guide";
import { workspaceRoute } from "../lib/workspace";

export function Brand({ href = "/" }: { href?: string }) {
  return <Link className="wordmark" href={href}><span className="brand-mark" aria-hidden="true">▶</span>E-Progress Tracker</Link>;
}

const links = [
  { href: "/courses", title: "All courses", symbol: "▤", page: "library" },
  { href: "/add-course", title: "Add course", symbol: "+", page: "add" },
  { href: "/how-it-works", title: "How it works", symbol: "?", page: "guide" },
];

export function Workspace({ user, name, estimates, signOut }: {
  user: User;
  name: string;
  estimates: boolean;
  signOut(): void;
}) {
  const pathname = usePathname();
  const route = workspaceRoute(pathname);
  const [openedFor, setOpenedFor] = useState<string | null>(null);
  const menuOpen = openedFor === pathname;
  useEffect(() => {
    if (!menuOpen) return;
    function key(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenedFor(null);
        document.getElementById("workspace-menu-toggle")?.focus();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [menuOpen]);

  return (
    <div className="workspace">
      <header className="mobile-header">
        <Brand href="/courses" />
        <button id="workspace-menu-toggle" className="menu-toggle" type="button" aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen} aria-controls="workspace-sidebar" onClick={() => setOpenedFor(menuOpen ? null : pathname)}>
          <span aria-hidden="true">{menuOpen ? "×" : "☰"}</span>
        </button>
      </header>
      <aside id="workspace-sidebar" className="sidebar" data-open={menuOpen}>
        <div className="sidebar-brand"><Brand href="/courses" /></div>
        <nav aria-label="Workspace">
          {links.map(({ href, title, symbol, page }) => (
            <Link key={href} href={href} onClick={() => setOpenedFor(null)}
              aria-current={route.page === page || (page === "library" && route.page === "course") ? "page" : undefined}>
              <span aria-hidden="true">{symbol}</span>{title}
            </Link>
          ))}
        </nav>
        <div className="sidebar-account">
          <span className="avatar" aria-hidden="true">{name.trim().slice(0, 1).toUpperCase()}</span>
          <div><strong>{name}</strong><button type="button" onClick={signOut}>Sign out</button></div>
        </div>
      </aside>
      <main id="workspace-main" className="workspace-main">
        {route.page === "guide" ? <Guide authenticated /> : <Library user={user} estimates={estimates} route={route} />}
      </main>
    </div>
  );
}
