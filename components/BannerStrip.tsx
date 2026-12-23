"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type Banner = { href: string; chip: string; title: string; meta: string; img: string; look: "flyer" | "photo" | "cat" };

/** Banner geser di atas beranda. Jalan sendiri pelan-pelan, berhenti begitu disentuh. */
export default function BannerStrip({ banners }: { banners: Banner[] }) {
  const box = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  const [auto, setAuto] = useState(true);
  const n = banners.length;

  function go(i: number) {
    const el = box.current;
    const k = el?.children[i] as HTMLElement | undefined;
    if (!el || !k) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: k.offsetLeft + k.offsetWidth / 2 - el.clientWidth / 2, behavior: calm ? "auto" : "smooth" });
  }

  useEffect(() => {
    if (!auto || n < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setTimeout(() => {
      // Jangan geser kalau lagi gak keliatan atau ketutup pop-up.
      if (!document.hidden && window.scrollY < 400 && !document.querySelector("dialog[open]")) go((at + 1) % n);
      else setAuto(false);
    }, 5000);
    return () => window.clearTimeout(t);
  }, [at, auto, n]);

  function onScroll() {
    const el = box.current;
    if (!el) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    const kids = [...el.children] as HTMLElement[];
    const dist = kids.map((k) => Math.abs(k.offsetLeft + k.offsetWidth / 2 - mid));
    setAt(dist.indexOf(Math.min(...dist)));
  }

  const stop = () => setAuto(false);
  return (
    <section aria-label="Banner club" onPointerDown={stop} onFocus={stop} onWheel={stop}>
      <ul ref={box} onScroll={onScroll} className="banner-strip">
        {banners.map((b, i) => (
          <li key={b.href + i}>
            <Link href={b.href} draggable={false} className="relative flex h-full items-center overflow-hidden rounded-3xl bg-nobe-ink text-paper">
              {b.look !== "cat" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={b.img} alt="" className={`absolute inset-0 h-full w-full object-cover ${b.look === "flyer" ? "scale-125 opacity-60 blur-xl" : "object-[50%_40%]"}`} />
              ) : <span className="absolute inset-0 bg-nobe-deep" />}
              <span className={`absolute inset-0 ${b.look === "photo" ? "bg-linear-to-t from-ink/85 via-ink/25 to-transparent" : b.look === "flyer" ? "bg-nobe-ink/45" : ""}`} />
              <span className={`relative min-w-0 flex-1 p-4 sm:p-7 ${b.look === "photo" ? "self-end" : ""}`}>
                <span className="inline-block rounded-full bg-ball px-2.5 py-1 text-xs font-bold text-ink sm:text-sm">{b.chip}</span>
                <span className="mt-2 line-clamp-3 break-words font-display text-lg leading-tight sm:text-3xl">{b.title}</span>
                <span className="mt-1.5 line-clamp-2 text-xs font-semibold text-paper/90 sm:text-base">{b.meta}</span>
              </span>
              {b.look !== "photo" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={b.img} alt="" className={b.look === "flyer" ? "relative mr-4 h-[86%] w-[33%] shrink-0 rotate-3 rounded-xl object-cover object-top sm:mr-8" : "relative mr-3 h-[88%] w-[40%] shrink-0 self-end object-contain object-bottom sm:mr-8"} />
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
      {n > 1 ? (
        <div className="flex justify-center">
          {banners.map((b, i) => (
            <button key={b.href + i} type="button" onClick={() => go(i)} aria-label={`Banner ${i + 1} dari ${n}`} aria-current={i === at || undefined} className="grid h-8 w-6 place-items-center">
              <span className={`block h-2 rounded-full transition-all ${i === at ? "w-5 bg-ball" : "w-2 bg-paper/50"}`} />
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}
