"use client";

import { collection, deleteDoc, doc, getDocs, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import ScrollBox from "@/components/ScrollBox";
import { db } from "@/lib/firebase";
import { Btn, Field, inputCls, Panel } from "./ui";

type Role = "admin" | "editor";
type Member = { email: string; role: Role };
type Person = { email: string; name: string };

const ROLE_INFO: Record<Role, { label: string; note: string }> = {
  admin: { label: "Admin", note: "Event, peserta (termasuk nomor WA), artikel, dan foto." },
  editor: { label: "Penulis", note: "Artikel, klasemen, dan foto aja. Gak bisa lihat data peserta." },
};

/** Atur siapa yang boleh masuk panel. Cuma owner yang bisa (dijaga firestore.rules). */
export default function TeamAdmin({ owner }: { owner: string }) {
  const [team, setTeam] = useState<Member[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("editor");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!db) return;
    return onSnapshot(
      collection(db, "admins"),
      (snap) => setTeam(snap.docs.map((d) => ({ email: d.id, role: d.data().role === "editor" ? "editor" : "admin" }))),
      (e) => {
        console.error("[tim]", e);
        setMsg("Daftar tim gagal dimuat. Refresh dan coba lagi.");
      },
    );
  }, []);

  // Saran: orang yang pernah daftar di 5 event terakhir, biar gak usah ngetik email.
  useEffect(() => {
    if (!db) return;
    const store = db;
    void (async () => {
      const events = await getDocs(query(collection(store, "events"), orderBy("date", "desc"), limit(5)));
      const lists = await Promise.all(events.docs.map((e) => getDocs(collection(store, "events", e.id, "contacts"))));
      const found = new Map<string, Person>();
      for (const d of lists.flatMap((l) => l.docs)) {
        const mail = String(d.data().email ?? "").toLowerCase();
        if (mail) found.set(mail, { email: mail, name: String(d.data().name ?? "") });
      }
      setPeople([...found.values()].sort((a, b) => a.name.localeCompare(b.name)));
    })().catch((e) => console.error("[tim] saran:", e));
  }, []);

  async function save(target: string, r: Role) {
    if (!db) return;
    const mail = target.trim().toLowerCase();
    if (!/^[^@\s/]+@[^@\s/]+\.[^@\s/]+$/.test(mail)) return setMsg("Email-nya belum bener.");
    if (mail === owner.toLowerCase()) return setMsg("Itu akun kamu sendiri, udah owner.");
    setBusy(true);
    setMsg(null);
    try {
      await setDoc(doc(db, "admins", mail), { role: r, updatedAt: serverTimestamp() });
      setEmail("");
      setMsg(`${mail} sekarang ${ROLE_INFO[r].label}. Suruh login di /admin pakai akun Google itu.`);
    } catch (e) {
      console.error(e);
      setMsg("Gagal nyimpen role. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(mail: string) {
    if (!db || !window.confirm(`Cabut akses ${mail}?`)) return;
    try {
      await deleteDoc(doc(db, "admins", mail));
      setMsg(`Akses ${mail} udah dicabut.`);
    } catch (e) {
      console.error(e);
      setMsg("Gagal nyabut akses. Coba lagi.");
    }
  }

  const candidates = people.filter((p) => p.email !== owner.toLowerCase() && !team.some((t) => t.email === p.email));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Panel title="Kasih role">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save(email, role);
          }}
          className="grid gap-4"
        >
          <Field label="Email Google">
            <input type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@gmail.com" autoCapitalize="none" required />
          </Field>
          <fieldset className="grid gap-2">
            <legend className="mb-2 font-extrabold uppercase">Role</legend>
            {(["editor", "admin"] as const).map((r) => (
              <label key={r} className={`flex cursor-pointer gap-3 rounded-xl border border-ink/20 p-3 ${role === r ? "bg-ball" : "bg-paper"}`}>
                <input type="radio" name="role" checked={role === r} onChange={() => setRole(r)} className="mt-1 accent-ink" />
                <span>
                  <span className="block font-extrabold">{ROLE_INFO[r].label}</span>
                  <span className="text-sm">{ROLE_INFO[r].note}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <Btn type="submit" disabled={busy}>{busy ? "Nyimpen…" : "Kasih akses"}</Btn>
          {msg ? <p role="status" className="break-words font-bold text-nobe-deep">{msg}</p> : null}
        </form>
        <h3 className="mb-2 mt-6 font-extrabold uppercase">Pernah daftar event</h3>
        <ScrollBox label="Orang yang pernah daftar" height="h-56">
          {candidates.length ? (
            <ul className="space-y-2">
              {candidates.map((p) => (
                <li key={p.email}>
                  <button type="button" onClick={() => setEmail(p.email)} className={`w-full rounded-xl border border-ink/20 p-2 text-left ${email === p.email ? "bg-ball" : "bg-paper"}`}>
                    <span className="block truncate font-bold">{p.name}</span>
                    <span className="block truncate text-xs text-muted">{p.email}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-2 text-sm text-muted">Belum ada. Ketik email-nya aja di atas.</p>
          )}
        </ScrollBox>
      </Panel>

      <Panel title="Tim sekarang">
        <ScrollBox label="Daftar tim">
          <ul className="space-y-2">
            <li className="rounded-xl border border-ink/20 bg-ball p-3">
              <p className="truncate font-bold">{owner}</p>
              <p className="text-sm">Owner (kamu)</p>
            </li>
            {team.map((t) => (
              <li key={t.email} className="rounded-xl border border-ink/20 bg-paper p-3">
                <p className="truncate font-bold">{t.email}</p>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <select aria-label={`Role ${t.email}`} className={inputCls} value={t.role} onChange={(e) => void save(t.email, e.target.value as Role)}>
                    <option value="editor">Penulis</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button type="button" onClick={() => void remove(t.email)} className="p-2 font-bold text-red-700 underline">Cabut</button>
                </div>
              </li>
            ))}
          </ul>
        </ScrollBox>
      </Panel>
    </div>
  );
}
