"use client";

import { useState } from "react";
import type { StandingRow } from "@/lib/standings";
import { Btn } from "./ui";

const EMPTY_ROW: StandingRow = { name: "", played: "", won: "", points: "" };
const COLS = [
  { key: "played", label: "Main" },
  { key: "won", label: "Menang" },
  { key: "points", label: "Poin" },
] as const;

const cellCls = "w-full min-w-0 rounded-lg border border-ink/20 bg-paper px-1.5 py-1.5 font-semibold";
const gridCls = "grid grid-cols-[1fr_2.4rem_2.9rem_2.6rem_1.1rem] items-center gap-1 sm:grid-cols-[1fr_4rem_4.5rem_4rem_1.75rem] sm:gap-1.5";

/** Form klasemen: isi nama + angka, urutannya otomatis dari poin. */
export default function StandingsEditor({
  initial,
  onSave,
  onClose,
  title = "Klasemen",
  cta = "Masukin",
  busy = false,
}: {
  initial: StandingRow[];
  onSave: (rows: StandingRow[]) => void;
  onClose?: () => void;
  title?: string;
  cta?: string;
  busy?: boolean;
}) {
  const [rows, setRows] = useState<StandingRow[]>(
    initial.length ? initial : Array.from({ length: 4 }, () => ({ ...EMPTY_ROW })),
  );
  const edit = (i: number, k: keyof StandingRow, v: string) =>
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: v } : r)));

  return (
    <div className="rounded-2xl border border-ink/15 bg-paper p-3">
      <p className="font-extrabold">{title}</p>
      <p className="mb-2 text-xs text-muted">Urutannya otomatis dari poin paling tinggi.</p>
      <div className={`${gridCls} mb-1 text-[0.55rem] font-extrabold sm:text-[0.65rem] uppercase text-muted`}>
        <span>Nama / tim</span>
        {COLS.map((c) => <span key={c.key} className="text-center">{c.label}</span>)}
        <span />
      </div>
      <div className="scrollbox h-56 space-y-1.5">
        {rows.map((r, i) => (
          <div key={i} className={gridCls}>
            <input aria-label={`Nama baris ${i + 1}`} className={cellCls} value={r.name} maxLength={60} onChange={(e) => edit(i, "name", e.target.value)} />
            {COLS.map((c) => (
              <input
                key={c.key}
                aria-label={`${c.label} baris ${i + 1}`}
                inputMode="numeric"
                maxLength={5}
                className={`${cellCls} text-center`}
                value={r[c.key]}
                onChange={(e) => edit(i, c.key, e.target.value)}
              />
            ))}
            <button type="button" aria-label={`Hapus baris ${i + 1}`} className="text-xl font-bold text-red-700" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}>
              ×
            </button>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Btn type="button" tone="ghost" onClick={() => setRows((rs) => [...rs, { ...EMPTY_ROW }])}>+ Pemain</Btn>
        <Btn type="button" disabled={busy || !rows.some((r) => r.name.trim())} onClick={() => onSave(rows)}>{cta}</Btn>
        {onClose ? <button type="button" className="px-2 text-sm font-bold underline" onClick={onClose}>Batal</button> : null}
      </div>
    </div>
  );
}
