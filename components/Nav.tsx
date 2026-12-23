import Image from "next/image";
import Link from "next/link";

const LINKS = [
  { href: "/events", label: "Event" },
  { href: "/articles", label: "Artikel" },
  { href: "/#club", label: "Club" },
];

export default function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b-4 border-ink bg-paper/95 backdrop-blur">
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
          <span className="font-display text-2xl leading-none tracking-tight text-nobe">
            NOBE
          </span>
          <span className="hidden text-[0.6rem] font-extrabold uppercase tracking-[0.35em] text-ink sm:inline">
            Pawdel Club
          </span>
        </Link>
        <ul className="flex shrink-0 items-center sm:gap-2">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="rounded-full px-2 py-1.5 text-xs sm:px-3 sm:text-sm font-extrabold uppercase tracking-wide hover:bg-nobe hover:text-paper"
              >
                {l.label}
              </Link>
            </li>
          ))}
          <li className="hidden sm:block">
            <Link
              href="/events"
              className="ml-1 rounded-full border-2 border-ink bg-ball px-4 py-1.5 text-sm font-extrabold uppercase tracking-wide block-shadow-sm transition-transform hover:-translate-y-0.5"
            >
              Ikut Main
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
