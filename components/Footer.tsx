import Link from "next/link";
import Wordmark from "./Wordmark";

export default function Footer() {
  return (
    <footer className="bg-nobe-ink text-cream">
      <div className="varsity-stripes h-6 opacity-90" aria-hidden />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 pb-24 pt-14 sm:px-6 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Wordmark className="h-auto w-full max-w-lg text-nobe" />
          <p className="mt-3 text-sm font-extrabold uppercase tracking-[0.5em]">Pawdel Club</p>
          <p className="mt-4 max-w-sm text-sm text-cream/70">
            Gak harus jago buat jadi bagian dari sini. Bawa sepatu, sisanya belajar bareng.
          </p>
        </div>
        <div>
          <p className="eyebrow text-ball">Jelajah</p>
          <ul className="mt-4 space-y-2 font-bold">
            <li><Link className="hover:text-ball" href="/events">Event</Link></li>
            <li><Link className="hover:text-ball" href="/articles">Cerita</Link></li>
            <li><Link className="hover:text-ball" href="/klasemen">Klasemen musim</Link></li>
            <li><Link className="hover:text-ball" href="/#club">Club</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow text-ball">Club</p>
          <p className="mt-4 font-varsity text-3xl leading-none">EST. 2026</p>
          <p className="mt-2 text-sm text-cream/70">Now Begin Padel. Itu kepanjangannya, itu juga ajakannya.</p>
        </div>
      </div>
      <div className="border-t border-cream/15 px-4 py-5 text-center text-xs uppercase tracking-[0.3em] text-cream/50">
        © {new Date().getFullYear()} NOBE Pawdel Club
      </div>
    </footer>
  );
}
