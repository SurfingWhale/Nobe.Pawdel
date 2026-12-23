"use client";

import { initializeApp, getApps, type FirebaseOptions } from "firebase/app";
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  getAuth,
  GoogleAuthProvider,
  initializeAuth,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const config: FirebaseOptions = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || undefined,
};

/** Tanpa env Firebase situsnya tetap jalan; login & daftar nampilin "segera dibuka". */
export const firebaseEnabled = Boolean(config.apiKey && config.projectId);

const app = firebaseEnabled ? (getApps()[0] ?? initializeApp(config)) : null;

/*
 * localStorage, bukan IndexedDB: popup Google bikin Safari nandain tab
 * pembukanya "hidden", dan persistence IndexedDB Firebase nge-throw
 * "Database is closing/hidden" persis setelah user milih akun. Pelajaran
 * dari situs untmd, dibawa ke sini dari awal.
 *
 * Dipasang di sini, BUKAN pas tombol login dipencet: kalau ada proses yang
 * ditunggu antara pencetan dan popup, Safari iPhone ngeblokir popup-nya.
 */
export const auth = !app
  ? null
  : typeof window === "undefined"
    ? getAuth(app)
    : initializeAuth(app, {
        persistence: browserLocalPersistence,
        popupRedirectResolver: browserPopupRedirectResolver,
      });
export const db = app ? getFirestore(app) : null;

/** Jangan taruh `await` apa pun sebelum signInWithPopup (lihat catatan di atas). */
export async function loginWithGoogle() {
  if (!auth) throw new Error("Firebase belum di-setup");
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return signInWithPopup(auth, provider);
}

export async function logout() {
  if (auth) await signOut(auth);
}

export function authErrorMessage(e: unknown): string {
  const code = (e as { code?: string })?.code ?? "";
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request")
    return "Login dibatalin.";
  if (code === "auth/popup-blocked")
    return "Popup login keblokir browser. Izinin popup buat situs ini terus coba lagi.";
  if (code === "auth/unauthorized-domain")
    return "Domain ini belum diizinin di Firebase Authentication (Authorized domains).";
  if (code === "auth/operation-not-allowed")
    return "Login Google belum diaktifin di Firebase Authentication.";
  return "Login gagal. Coba lagi sebentar.";
}
