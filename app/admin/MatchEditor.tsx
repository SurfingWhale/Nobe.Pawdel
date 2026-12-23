"use client";

import { useEffect, useState } from "react";
import { cleanName, matchProblem, tally, type MatchSheet } from "@/lib/matches";
import type { StandingRow } from "@/lib/standings";
import { Btn } from "./ui";

type Player = { id: number; name: string };
type Slot = number | "";
type Row = { id: number; p: [Slot, Slot, Slot, Slot]; sa: string; sb: string };
type State = { players: Player[]; rows: Row[]; bonus: string };

const SLOTS = ["Tim 1, pemain 1", "Tim 1, pemain 2", "Tim 2, pemain 1", "Tim 2, pemain 2"];
const cellCls = "w-full min-w-0 rounded-lg border border-ink/20 bg-paper px-1.5 py-1.5 font-semibold";
const nextId = (xs: { id: number }[]) => Math.max(0, ...xs.map((x) => x.id)) + 1;
const blank = (id: number): Row => ({ id, p: ["", "", "", ""], sa: "", sb: "" });
const isEmpty = (r: Row) => r.p.every((x) => x === "") && !r.sa && !r.sb;

function fromSheet(names: string[], sheet: MatchSheet): State {
  const all = [...names, ...sheet.matches.flatMap((m) => [...m.a, ...m.b])].map(cleanName).filter(Boolean);
  const players = [...new Set(all)].map((name, i) => ({ id: i + 1, name }));
  const find = (name?: string): Slot => players.find((p) => p.name === cleanName(name ?? ""))?.id ?? "";
  const rows = sheet.matches.map((m, i): Row => ({ id: i + 1, p: [find(m.a[0]), find(m.a[1]), find(m.b[0]), find(m.b[1])], sa: m.sa, sb: m.sb }));
  return { players, rows: rows.length ? rows : [blank(1)], bonus: sheet.bonus ? String(sheet.bonus) : "" };
}

/** Ketikan yang belum ditayangin, disimpen di HP ini biar gak ilang kalau halamannya ketutup. */
function readDraft(key: string, base: string): State | null {
  try {
    const d = JSON.parse(localStorage.getItem(key) ?? "null");
    return d?.base === base && Array.isArray(d.state?.players) && Array.isArray(d.state?.rows) ? d.state : null;
  } catch {
    return null;
  }
}

/** Form skor per match: pilih pemain, isi skor, klasemennya kehitung sendiri. */
export default function MatchEditor({
  slug,
  base,
  names,
  sheet,
  cta,
  busy,
  onSave,
}: {
  slug: string;
  /** Versi hasil yang lagi tayang; draft dari versi lama gak dipakai lagi. */
  base: string;
  names: string[];
  sheet: MatchSheet;
  cta: string;
  busy: boolean;
  onSave: (rows: StandingRow[], sheet: MatchSheet) => void;
}) {
  const key = `nobe-match-${slug}`;
  const [state, setState] = useState<State>(() => readDraft(key, base) ?? fromSheet(names, sheet));
  const [touched, setTouched] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const { players, rows, bonus } = state;

  useEffect(() => {
    if (!touched) return;
    try {
      localStorage.setItem(key, JSON.stringify({ base, state }));
    } catch {
      // Penyimpanan penuh atau diblokir: form-nya tetap jalan.
    }
  }, [touched, key, base, state]);

  function change(fn: (s: State) => State) {
    setTouched(true);
    setErr(null);
    setState(fn);
  }
  const editRow = (id: number, patch: (r: Row) => Row) => change((s) => ({ ...s, rows: s.rows.map((r) => (r.id === id ? patch(r) : r)) }));

  const nameOf = (id: Slot) => cleanName(players.find((p) => p.id === id)?.name ?? "");
  const toSheet = (list: Row[]): MatchSheet => ({
    matches: list.map((r) => ({ a: [nameOf(r.p[0]), nameOf(r.p[1])], b: [nameOf(r.p[2]), nameOf(r.p[3])], sa: r.sa, sb: r.sb })),
    bonus: Math.max(0, Math.floor(Number(bonus) || 0)),
  });
  const used = (id: number) => rows.filter((r) => r.p.includes(id)).length;
  const problems = rows.map((r, i) => (isEmpty(r) ? "" : matchProblem(toSheet([r]).matches[0]) && `Match ${i + 1}: ${matchProblem(toSheet([r]).matches[0])}.`));
  const totals = tally(toSheet(rows));

  function submit() {
    const filled = rows.filter((r) => !isEmpty(r));
    const seen = players.map((p) => cleanName(p.name).toLowerCase()).filter(Boolean);
    if (new Set(seen).size !== seen.length) return setErr("Ada dua pemain yang namanya sama. Bedain dulu, misalnya Rona A dan Rona B.");
    const bad = problems.find(Boolean);
    if (bad) return setErr(bad);
    if (!filled.length) return setErr("Belum ada match yang diisi.");
    const out = toSheet(filled);
    onSave(tally(out), out);
  }

  return (
    <div className="space-y-4 rounded-2xl border border-ink/15 bg-paper p-3">
      <div>
        <p className="font-extrabold">1. Pemain</p>
        <p className="mb-2 text-xs text-muted">Namanya bisa dipendekin. Skor match-nya ikut nama baru.</p>
        <div className="scrollbox h-40 space-y-1.5" role="region" aria-label="Daftar pemain" tabIndex={0}>
          {players.map((p, i) => (
            <div key={p.id} className="grid grid-cols-[1fr_4rem] items-center gap-2">
              <input
                aria-label={`Pemain ${i + 1}`}
                className={cellCls}
                value={p.name}
                maxLength={40}
                onChange={(e) => change((s) => ({ ...s, players: s.players.map((x) => (x.id === p.id ? { ...x, name: e.target.value } : x)) }))}
              />
              {used(p.id) ? (
                <span className="text-center text-xs font-bold text-muted">{used(p.id)} match</span>
              ) : (
                <button type="button" aria-label={`Hapus pemain ${i + 1}`} className="min-h-9 text-xl font-bold text-red-700" onClick={() => change((s) => ({ ...s, players: s.players.filter((x) => x.id !== p.id) }))}>×</button>
              )}
            </div>
          ))}
        </div>
        <Btn type="button" tone="ghost" className="mt-2" onClick={() => change((s) => ({ ...s, players: [...s.players, { id: nextId(s.players), name: "" }] }))}>+ Pemain</Btn>
      </div>

      <div>
        <p className="font-extrabold">2. Skor tiap match</p>
        <p className="mb-2 text-xs text-muted">Main satu lawan satu? Kosongin pemain keduanya.</p>
        <div className="scrollbox h-80 space-y-3" role="region" aria-label="Daftar match" tabIndex={0}>
          {rows.map((r, i) => (
            <fieldset key={r.id} className="rounded-xl border border-ink/20 bg-cream p-2">
              <legend className="sr-only">Match {i + 1}</legend>
              <div className="mb-1 flex items-center justify-between">
                <span className="text-sm font-extrabold">Match {i + 1}</span>
                <button type="button" aria-label={`Hapus match ${i + 1}`} className="min-h-9 min-w-9 text-xl font-bold text-red-700" onClick={() => change((s) => ({ ...s, rows: s.rows.filter((x) => x.id !== r.id) }))}>×</button>
              </div>
              {([0, 2] as const).map((from) => (
                <div key={from} className="mb-1.5 grid grid-cols-[1fr_1fr_3rem] gap-1.5">
                  {[from, from + 1].map((slot) => (
                    <select
                      key={slot}
                      aria-label={`Match ${i + 1}, ${SLOTS[slot]}`}
                      className={cellCls}
                      value={r.p[slot]}
                      onChange={(e) => editRow(r.id, (x) => ({ ...x, p: x.p.map((v, j) => (j === slot ? (e.target.value ? Number(e.target.value) : "") : v)) as Row["p"] }))}
                    >
                      <option value="">Pilih</option>
                      {players.filter((p) => p.id === r.p[slot] || (p.name.trim() && !r.p.includes(p.id))).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  ))}
                  <input
                    aria-label={`Match ${i + 1}, skor tim ${from ? 2 : 1}`}
                    inputMode="numeric"
                    maxLength={3}
                    className={`${cellCls} text-center`}
                    value={from ? r.sb : r.sa}
                    onChange={(e) => {
                      const v = e.target.value.replace(/\D/g, "");
                      editRow(r.id, (x) => (from ? { ...x, sb: v } : { ...x, sa: v }));
                    }}
                  />
                </div>
              ))}
            </fieldset>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Btn type="button" tone="ghost" onClick={() => change((s) => ({ ...s, rows: [...s.rows, blank(nextId(s.rows))] }))}>+ Match</Btn>
          <label className="flex items-center gap-2 text-sm font-bold">
            Bonus per match kurang
            <input inputMode="numeric" maxLength={2} placeholder="0" className={`${cellCls} max-w-14 text-center`} value={bonus} onChange={(e) => { const v = e.target.value.replace(/\D/g, ""); change((s) => ({ ...s, bonus: v })); }} />
          </label>
        </div>
        <p className="mt-1 text-xs text-muted">Bonus buat yang match-nya lebih dikit dari pemain lain. Kosongin kalau gak dipakai.</p>
      </div>

      <div>
        <p className="font-extrabold">3. Klasemen otomatis</p>
        <p className="mb-2 text-xs text-muted">Poin pemain = total skor timnya. Match yang belum lengkap belum dihitung.</p>
        <div className="scrollbox h-56" role="region" aria-label="Klasemen otomatis" tabIndex={0}>
          {totals.length ? (
            <table className="w-full text-sm">
              <thead><tr className="text-[0.65rem] uppercase text-muted"><th scope="col" className="text-left">Nama</th><th scope="col">Main</th><th scope="col">Menang</th><th scope="col">Poin</th></tr></thead>
              <tbody>
                {totals.map((t, i) => (
                  <tr key={t.name} className="border-t border-ink/10 text-center">
                    <td className="py-1.5 text-left font-bold [overflow-wrap:anywhere]">{i + 1}. {t.name}</td><td>{t.played}</td><td>{t.won}</td><td className="font-extrabold">{t.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-muted">Isi satu match dulu, nanti klasemennya muncul di sini.</p>
          )}
        </div>
      </div>

      {err ? <p role="alert" className="font-bold text-red-700">{err}</p> : null}
      <Btn type="button" disabled={busy} onClick={submit}>{cta}</Btn>
      {touched && !busy ? <p className="text-xs text-muted">Ketikan kamu kesimpen di HP ini sampai hasilnya ditayangin.</p> : null}
    </div>
  );
}
