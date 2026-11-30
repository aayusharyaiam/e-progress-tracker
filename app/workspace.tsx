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

export function Workspace({ user, name, estimates, signOut }: {
  user: User;
  name: string;
  estimates: boolean;
  signOut(): void;
}) {
  const pathname = usePathname();
  const route = workspaceRoute(pathname);
  const menu = useResponsiveMenu();
  const [collapsed, setCollapsed] = useState(false);
  const sidebarAction = collapsed ? "Expand sidebar" : "Collapse sidebar";

  return (
    <div className="workspace" data-sidebar-collapsed={collapsed}>
      <header className="mobile-header">
        <Brand href="/courses" onClick={menu.close} />
        <button id={menu.toggleId} className="menu-toggle" type="button" aria-label={menu.open ? "Close menu" : "Open menu"}
          aria-expanded={menu.open} aria-controls="workspace-sidebar" onClick={menu.toggle}>
          <span aria-hidden="true">{menu.open ? "×" : "☰"}</span>
        </button>
      </header>
      <aside id="workspace-sidebar" className="sidebar" data-open={menu.open}>
        <div className="sidebar-brand"><Brand href="/courses" /></div>
        <button type="button" className="sidebar-toggle" aria-controls="workspace-navigation" aria-expanded={!collapsed}
          aria-label={sidebarAction} title={sidebarAction} onClick={() => setCollapsed(!collapsed)}>
          <span aria-hidden="true">▥</span><span className="sidebar-label">{sidebarAction}</span>
        </button>
        <nav id="workspace-navigation" aria-label="Workspace">
          {workspaceLinks.map(({ href, title, symbol, page }) => (
            <Link key={href} href={href} onClick={menu.close} aria-label={title} title={collapsed ? title : undefined}
              aria-current={route.page === page || (page === "library" && route.page === "course") ? "page" : undefined}>
              <span aria-hidden="true">{symbol}</span><span className="sidebar-label">{title}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-account">
          <span className="avatar" aria-hidden="true">{name.trim().slice(0, 1).toUpperCase()}</span>
          <div className="sidebar-account-details"><strong>{name}</strong><button type="button" onClick={signOut}>Sign out</button></div>
          <button type="button" className="sidebar-icon-signout" aria-label="Sign out" title="Sign out" onClick={signOut}>⏻</button>
        </div>
      </aside>
      <div className="workspace-content" inert={menu.open}>
        <main id="workspace-main" className="workspace-main">
          {route.page === "guide" ? <Guide authenticated /> : route.page === "about" ? <AboutDeveloper signedIn />
            : <Library user={user} estimates={estimates} route={route} />}
        </main>
        <SiteFooter signedIn />
      </div>
    </div>
  );
}
