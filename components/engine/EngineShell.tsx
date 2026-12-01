"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Icon, { type IconName } from "./Icons";

export type Badges = { drafts: number; references: number; channels: string };

type Item = { href: string; label: string; hint: string; icon: IconName; badge?: keyof Badges };
const GROUPS: { title?: string; items: Item[] }[] = [
  { items: [{ href: "/engine", label: "Home", hint: "What needs you today", icon: "home" }] },
  {
    title: "Create",
    items: [
      { href: "/engine/content", label: "Post drafts", hint: "From your latest Instagram post", icon: "drafts", badge: "drafts" },
      { href: "/engine/references", label: "References", hint: "Upload a post you love", icon: "reference", badge: "references" },
      { href: "/engine/voice", label: "Voice Studio", hint: "Voiceovers and videos", icon: "voice" },
    ],
  },
  { title: "Publish", items: [{ href: "/engine/channels", label: "Channels", hint: "Connect your accounts", icon: "channels", badge: "channels" }] },
  {
    title: "Grow",
    items: [
      { href: "/engine/aeo", label: "AI search", hint: "How AI answers cite 10am", icon: "search" },
      { href: "/engine/growth", label: "Phase Three", hint: "What comes next", icon: "growth" },
    ],
  },
];

// The engine's frame: a sidebar on desktop, a top bar with a slide-out menu on
// phones. The login page renders on its own.
export default function EngineShell({ badges, children }: { badges: Badges; children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);

  if (path === "/engine/login") return <main className="eng-login-wrap">{children}</main>;

  const active = (href: string) => (href === "/engine" ? path === "/engine" : path.startsWith(href));
  const current = GROUPS.flatMap((g) => g.items).find((i) => active(i.href));

  return (
    <div className={`eng-app${open ? " menu-open" : ""}`}>
      <aside className="eng-side" aria-label="Engine menu">
        <Link href="/engine" className="eng-side-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.png?v=2" alt="" />
          <span>
            <b>The 10am Engine</b>
            <small>Private workspace</small>
          </span>
        </Link>
        <nav className="eng-side-nav">
          {GROUPS.map((g, gi) => (
            <div key={gi} className="eng-side-group">
              {g.title ? <div className="eng-side-title">{g.title}</div> : null}
              {g.items.map((i) => {
                const b = i.badge ? badges[i.badge] : null;
                return (
                  <Link key={i.href} href={i.href} className={`eng-side-link${active(i.href) ? " on" : ""}`}>
                    <Icon name={i.icon} />
                    <span className="eng-side-text">
                      <span>{i.label}</span>
                      <small>{i.hint}</small>
                    </span>
                    {b ? <span className={`eng-side-badge${typeof b === "number" ? " count" : ""}`}>{b}</span> : null}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="eng-side-foot">Nothing is posted without your approval.</div>
      </aside>
      <button className="eng-scrim" aria-label="Close menu" onClick={() => setOpen(false)} />

      <div className="eng-body">
        <header className="eng-mobilebar">
          <button className="eng-iconbtn" aria-label="Open menu" onClick={() => setOpen(true)}><Icon name="menu" size={22} /></button>
          <span className="eng-mobilebar-title">{current?.label ?? "The 10am Engine"}</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.png?v=2" alt="" className="eng-mobilebar-logo" />
        </header>
        <main className="eng-main">{children}</main>
      </div>
    </div>
  );
}
