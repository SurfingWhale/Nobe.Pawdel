"use client";

import { useEffect } from "react";

/**
 * Elemen [data-rise] yang masih di bawah layar disiapin dulu, terus muncul pas
 * di-scroll. Tanpa JavaScript atau dengan "kurangi gerakan": langsung tampil.
 */
export default function Reveal() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wait = [...document.querySelectorAll<HTMLElement>("[data-rise]")].filter((e) => e.getBoundingClientRect().top > window.innerHeight);
    wait.forEach((e) => e.classList.add("pre"));
    const io = new IntersectionObserver((list) => {
      for (const e of list) {
        if (!e.isIntersecting && e.boundingClientRect.top > 0) continue;
        e.target.classList.remove("pre");
        io.unobserve(e.target);
      }
    }, { rootMargin: "0px 0px -8% 0px" });
    // Class .pre dipasang dulu satu frame tanpa transisi, baru diawasin.
    const f = requestAnimationFrame(() => wait.forEach((e) => io.observe(e)));
    return () => {
      cancelAnimationFrame(f);
      io.disconnect();
      wait.forEach((e) => e.classList.remove("pre"));
    };
  }, []);
  return null;
}
