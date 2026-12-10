"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { User } from "firebase/auth";
import { Library } from "./library";
import { Guide } from "./guide";
import { AboutDeveloper } from "./about-developer";
import { Brand, SiteFooter, useResponsiveMenu, workspaceLinks } from "./navigation";
import { workspaceRoute } from "../lib/workspace";

const sidebarPreference = "e-progress-sidebar-hidden";

export function Workspace({ user, name, estimates, signOut }: {
  user: User;
  name: string;
  estimates: boolean;
  signOut(): void;
}) {
  const pathname = usePathname();
  const route = workspaceRoute(pathname);
  const menu = useResponsiveMenu();
  const [sidebarHidden, setSidebarHidden] = useState(() => {
    try {
      return typeof window !== "undefined" && localStorage.getItem(sidebarPreference) === "true";
    } catch {
      return false;
    }
  });
  const sidebarAction = sidebarHidden ? "Show sidebar" : "Hide sidebar";

  function toggleSidebar() {
    const next = !sidebarHidden;
    setSidebarHidden(next);
    try {
      localStorage.setItem(sidebarPreference, String(next));
    } catch {
      // The sidebar remains usable when browser storage is unavailable.
    }
  }

  return (
    <div className="workspace" data-sidebar-hidden={sidebarHidden}>
      <header className="mobile-header">
        <Brand href="/courses" onClick={menu.close} />
        <button id={menu.toggleId} className="menu-toggle" type="button" aria-label={menu.open ? "Close menu" : "Open menu"}
          aria-expanded={menu.open} aria-controls="workspace-sidebar" onClick={menu.toggle}>
          <span aria-hidden="true">{menu.open ? "×" : "☰"}</span>
        </button>
      </header>
      <aside id="workspace-sidebar" className="sidebar" data-open={menu.open}>
        <div className="sidebar-brand"><Brand href="/courses" /></div>
        <nav id="workspace-navigation" aria-label="Workspace">
          {workspaceLinks.map(({ href, title, symbol, page }) => (
            <Link key={href} href={href} onClick={menu.close} aria-label={title}
              aria-current={route.page === page || (page === "library" && route.page === "course") ? "page" : undefined}>
              <span aria-hidden="true">{symbol}</span><span>{title}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-account">
          {name && <span className="avatar" aria-hidden="true">{name.trim().slice(0, 1).toUpperCase()}</span>}
          <div>
            {name ? <strong>{name}</strong> : <strong role="status">Loading your profile…</strong>}
            <button type="button" onClick={signOut}>Sign out</button>
          </div>
        </div>
      </aside>
      <div className="workspace-content" inert={menu.open}>
        <header className="workspace-topbar">
          <button type="button" className="secondary sidebar-toggle" aria-controls="workspace-sidebar"
            aria-expanded={!sidebarHidden} onClick={toggleSidebar}>
            <span aria-hidden="true" className="sidebar-toggle-icon" />{sidebarAction}
          </button>
          {sidebarHidden && <Brand href="/courses" />}
        </header>
        <main id="main-content" className="workspace-main" tabIndex={-1}>
          {route.page === "guide" ? <Guide authenticated /> : route.page === "about" ? <AboutDeveloper signedIn />
            : <div inert={!name}><Library user={user} estimates={estimates} route={route} /></div>}
        </main>
        <SiteFooter signedIn />
      </div>
    </div>
  );
}
