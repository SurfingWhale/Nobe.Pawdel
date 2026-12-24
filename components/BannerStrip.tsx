"use client";

import { pic } from "@/lib/media";
import Link from "next/link";
import { useRef, useState } from "react";
import PlayPause from "./PlayPause";
import { useAutoplay } from "./useAutoplay";

export type Banner = { href: string; chip: string; title: string; meta: string; img: string; look: "flyer" | "photo" | "art"; cta: string };

/** Banner geser di atas beranda. Jalan sendiri pelan-pelan, diam dulu kalau disentuh. */
export default function BannerStrip({ banners }: { banners: Banner[] }) {
  const box = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  const n = banners.length;

  function go(i: number) {
    const el = box.current;
    const k = el?.children[i] as HTMLElement | undefined;
    if (!el || !k) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: k.offsetLeft + k.offsetWidth / 2 - el.clientWidth / 2, behavior: calm ? "auto" : "smooth" });
  }

  const play = useAutoplay(box, () => go((at + 1) % n), 5000);

  function onScroll() {
    const el = box.current;
    if (!el) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    const kids = [...el.children] as HTMLElement[];
    const dist = kids.map((k) => Math.abs(k.offsetLeft + k.offsetWidth / 2 - mid));
    setAt(dist.indexOf(Math.min(...dist)));
  }

  return (
    <section aria-label="Banner club" {...play.hands}>
      <ul ref={box} onScroll={onScroll} className="banner-strip">
        {banners.map((b, i) => (
          <li key={b.href + i}>
            <Link href={b.href} draggable={false} className={`relative flex h-full items-center overflow-hidden rounded-xl border-2 border-ink ${b.look === "art" ? "bg-ball text-ink" : "bg-nobe-ink text-paper"}`}>
              {b.look === "photo" ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img {...pic(b.img, "(min-width: 48rem) 46rem, 70vw")} alt="" className="shimmer absolute inset-0 h-full w-full object-cover object-[50%_40%]" />
                  {/* Redup di bawah tulisan aja, biar kebaca di foto apa pun. */}
                  <span className="absolute inset-0 bg-linear-to-t from-ink/85 via-ink/30 to-transparent" />
                </>
              ) : null}
              <span className={`relative z-10 min-w-0 flex-1 p-4 max-[359px]:py-2 sm:p-8 ${b.look === "photo" ? "self-end" : ""}`}>
                <span className="block text-xs font-bold sm:text-base">{b.chip}</span>
                <span className="title mt-1 line-clamp-3 break-words text-xl sm:text-4xl">{b.title}</span>
                {b.meta ? <span className="mt-1 line-clamp-1 text-xs font-semibold sm:text-base">{b.meta}</span> : null}
                <span className={`mt-2.5 inline-block text-sm font-extrabold underline decoration-2 underline-offset-4 sm:mt-5 sm:text-lg ${b.look === "art" ? "" : "text-ball"}`}>{b.cta}</span>
              </span>
              {b.look !== "photo" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img {...pic(b.img, "(min-width: 48rem) 20rem, 42vw")} alt="" className={b.look === "flyer" ? "shimmer h-full w-[42%] shrink-0 border-l-2 border-ink bg-cream object-cover object-top" : "h-[82%] w-[46%] shrink-0 self-end object-contain object-bottom sm:mr-6"} />
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
      {n > 1 ? (
        <div className="flex items-center justify-center pl-11">
          {banners.map((b, i) => (
            <button key={b.href + i} type="button" onClick={() => go(i)} aria-label={`Banner ${i + 1} dari ${n}`} aria-current={i === at || undefined} className="grid h-11 w-6 place-items-center">
              <span className={`block h-2 rounded-full transition-all ${i === at ? "w-5 bg-nobe" : "w-2 bg-ink/25"}`} />
            </button>
          ))}
          <PlayPause on={play.on} onClick={play.toggle} className="text-muted" />
        </div>
      ) : null}
    </section>
  );
}
