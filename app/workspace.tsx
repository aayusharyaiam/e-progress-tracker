"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { User } from "firebase/auth";
import { Library } from "./library";
import { Guide } from "./guide";
import { AboutDeveloper } from "./about-developer";
import { Brand, SiteFooter, useResponsiveMenu, workspaceLinks } from "./navigation";
import { workspaceRoute } from "../lib/workspace";

export function Workspace({ user, name, estimates, signOut }: {
  user: User;
  name: string;
  estimates: boolean;
  signOut(): void;
}) {
  const pathname = usePathname();
  const route = workspaceRoute(pathname);
  const menu = useResponsiveMenu();

  return (
    <div className="workspace">
      <header className="mobile-header">
        <Brand href="/courses" onClick={menu.close} />
        <button id={menu.toggleId} className="menu-toggle" type="button" aria-label={menu.open ? "Close menu" : "Open menu"}
          aria-expanded={menu.open} aria-controls="workspace-sidebar" onClick={menu.toggle}>
          <span aria-hidden="true">{menu.open ? "×" : "☰"}</span>
        </button>
      </header>
      <aside id="workspace-sidebar" className="sidebar" data-open={menu.open}>
        <div className="sidebar-brand"><Brand href="/courses" /></div>
        <nav aria-label="Workspace">
          {workspaceLinks.map(({ href, title, symbol, page }) => (
            <Link key={href} href={href} onClick={menu.close}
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
      <div className="workspace-content">
        <main id="workspace-main" className="workspace-main">
          {route.page === "guide" ? <Guide authenticated /> : route.page === "about" ? <AboutDeveloper signedIn />
            : <Library user={user} estimates={estimates} route={route} />}
        </main>
        <SiteFooter signedIn />
      </div>
    </div>
  );
}
