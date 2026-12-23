"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Gerakan yang sama di semua halaman:
 * - [data-rise] yang masih di bawah layar disiapin dulu (.pre), terus muncul
 *   (.in) pas di-scroll. data-rise="isi" munculin isinya satu-satu.
 * - Foto .shimmer yang baru kelar dimuat muncul pelan, gak nongol mendadak.
 * Tanpa JavaScript atau dengan "kurangi gerakan": langsung tampil.
 */
export default function Reveal() {
  const path = usePathname();

  useEffect(() => {
    function loaded(e: Event) {
      const img = e.target;
      if (!(img instanceof HTMLImageElement) || !img.classList.contains("shimmer")) return;
      img.style.animation = "none";
      img.style.backgroundImage = "none";
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) img.animate([{ opacity: 0 }, {}], { duration: 350, easing: "ease-out" });
    }
    // Event load gambar gak naik ke atas, jadi ditangkap di fase capture.
    document.addEventListener("load", loaded, true);
    return () => document.removeEventListener("load", loaded, true);
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wait = [...document.querySelectorAll<HTMLElement>("[data-rise]")].filter((e) => e.getBoundingClientRect().top > window.innerHeight);
    const timers: number[] = [];
    wait.forEach((e) => e.classList.add("pre"));
    const io = new IntersectionObserver((list) => {
      for (const e of list) {
        if (!e.isIntersecting && e.boundingClientRect.top > 0) continue;
        const el = e.target;
        el.classList.replace("pre", "in");
        timers.push(window.setTimeout(() => el.classList.remove("in"), 1600));
        io.unobserve(el);
      }
    }, { rootMargin: "0px 0px -8% 0px" });
    // Class .pre dipasang dulu satu frame tanpa transisi, baru diawasin.
    const f = requestAnimationFrame(() => wait.forEach((e) => io.observe(e)));
    return () => {
      cancelAnimationFrame(f);
      io.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
      wait.forEach((e) => e.classList.remove("pre", "in"));
    };
  }, [path]);

  return null;
}
