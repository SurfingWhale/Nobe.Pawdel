"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Wordmark from "./Wordmark";

const LINKS = [
  { href: "/events", label: "Event" },
  { href: "/articles", label: "Cerita" },
  { href: "/klasemen", label: "Skor" },
];

export default function Nav() {
  const path = usePathname();
  const here = (href: string) => path.startsWith(href) || (href === "/klasemen" && path.startsWith("/pemain"));
  return (
    <header className="sticky top-0 z-50 border-b border-ink/15 bg-paper/95 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2" aria-label="NOBE Pawdel Club, beranda">
          <Image
            src="/brand/nobe-mascot.png"
            alt=""
            width={488}
            height={383}
            className="h-9 w-auto"
            priority
          />
          <Wordmark className="h-3 w-auto text-nobe min-[360px]:h-4 sm:h-5" />
          <span className="hidden text-[0.6rem] font-extrabold uppercase tracking-[0.35em] text-ink sm:inline">
            Pawdel Club
          </span>
        </Link>
        <ul className="flex shrink-0 items-center sm:gap-2">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={here(l.href) ? "page" : undefined}
                className="nav-link grid min-h-11 place-items-center px-2.5 text-sm font-bold hover:text-nobe sm:px-4 sm:text-base"
              >
                {l.label}
              </Link>
            </li>
          ))}
          <li className="hidden sm:block">
            <Link
              href="/events"
              className="ml-1 rounded-full border border-ink/20 bg-ball px-4 py-1.5 text-sm font-extrabold uppercase tracking-wide block-shadow-sm transition-transform hover:-translate-y-0.5"
            >
              Ikut Main
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
