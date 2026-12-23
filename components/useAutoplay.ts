"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/**
 * Geseran jalan sendiri. Diam kalau: gak keliatan di layar, ada pop-up, baru
 * aja disentuh (8 detik), dipencet jeda, atau HP-nya di-set "kurangi gerakan".
 */
export function useAutoplay(box: RefObject<HTMLElement | null>, step: () => void, ms: number) {
  const [on, setOn] = useState(true);
  const touched = useRef(0);
  const latest = useRef(step);
  useEffect(() => {
    latest.current = step;
  });
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setOn(false);
  }, []);
  useEffect(() => {
    const el = box.current;
    if (!on || !el) return;
    let seen = false;
    const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting), { threshold: 0.5 });
    io.observe(el);
    const t = window.setInterval(() => {
      if (seen && !document.hidden && Date.now() - touched.current > 8000 && !document.querySelector("dialog[open]")) latest.current();
    }, ms);
    return () => {
      io.disconnect();
      window.clearInterval(t);
    };
  }, [box, on, ms]);

  const touch = () => {
    touched.current = Date.now();
  };
  return {
    on,
    toggle: () => {
      touched.current = 0;
      setOn((v) => !v);
    },
    hands: { onPointerDown: touch, onWheel: touch, onTouchMove: touch, onKeyDown: touch },
  };
}
