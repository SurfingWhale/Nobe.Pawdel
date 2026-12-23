"use client";

import { collection, deleteDoc, doc, setDoc, type Firestore } from "firebase/firestore";
import { auth } from "@/lib/firebase";
import { prepareImage, preparePhoto } from "@/lib/imagePrep";

/** Simpen satu gambar jadi dua dokumen media (full + og). Balikin ID-nya. */
export async function uploadImage(db: Firestore, file: File) {
  const { full, og } = await prepareImage(file);
  const fullRef = doc(collection(db, "media"));
  const ogRef = doc(collection(db, "media"));
  const createdAt = new Date().toISOString();
  await Promise.all([
    setDoc(fullRef, { data: full.data, type: "image/jpeg", w: full.w, h: full.h, createdAt }),
    setDoc(ogRef, { data: og.data, type: "image/jpeg", w: og.w, h: og.h, createdAt }),
  ]);
  return { fullId: fullRef.id, ogId: ogRef.id, w: full.w, h: full.h, kb: Math.round(full.bytes / 1024) };
}

/** Simpen satu foto buat isi artikel. Balikin ID-nya. */
export async function uploadPhoto(db: Firestore, file: File) {
  const p = await preparePhoto(file);
  const ref = doc(collection(db, "media"));
  await setDoc(ref, { data: p.data, type: "image/jpeg", w: p.w, h: p.h, createdAt: new Date().toISOString() });
  return ref.id;
}

export async function deleteMedia(db: Firestore, ids: string[]) {
  await Promise.all(
    ids.filter(Boolean).map((id) => deleteDoc(doc(db, "media", id)).catch((e) => console.warn("[media] hapus", id, e))),
  );
}

/** Minta halaman publik dibikin ulang sekarang. Gagal pun gak apa-apa: ISR 60 detik tetap jalan. */
export async function revalidate(paths: string[]) {
  try {
    const token = await auth?.currentUser?.getIdToken();
    if (!token) return;
    await fetch("/api/revalidate", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ paths }),
    });
  } catch (e) {
    console.warn("[revalidate]", e);
  }
}

export function randomSuffix(n = 4) {
  return Math.random().toString(36).slice(2, 2 + n);
}
