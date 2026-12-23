"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import PageSkeleton from "./Skeleton";

export function BallLoader({ label = "Bentar, ngambil bola…", className = "" }: { label?: string; className?: string }) {
  return (
    <span role="status" className={`inline-flex items-center gap-3 rounded-full bg-ink py-2.5 pl-4 pr-5 text-sm font-bold text-paper ${className}`}>
      <span className="ball-court" aria-hidden><span className="ball" /></span>
      {label}
    </span>
  );
}

/** Pindah halaman yang kerasa lama (di atas 0,2 detik) dikasih kerangka halaman tujuan + bola mantul. */
export default function PageLoader() {
  const path = usePathname();
  const [going, setGoing] = useState("");

  useEffect(() => {
    setGoing("");
    let t = 0;
    let end = 0;
    function click(e: MouseEvent) {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target || a.hasAttribute("download")) return;
      const to = new URL(a.href, window.location.href);
      if (to.origin !== window.location.origin || to.pathname === window.location.pathname) return;
      window.clearTimeout(t);
      window.clearTimeout(end);
      t = window.setTimeout(() => setGoing(to.pathname), 200);
      end = window.setTimeout(() => setGoing(""), 10_000);
    }
    document.addEventListener("click", click, true);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(end);
      document.removeEventListener("click", click, true);
    };
  }, [path]);

  return going ? (
    <>
      {going.startsWith("/admin") ? null : <div className="skel-page fixed inset-x-0 bottom-0 top-16 z-40 overflow-hidden bg-paper" aria-hidden><PageSkeleton path={going} /></div>}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[70] text-center"><BallLoader /></div>
    </>
  ) : null;
}
