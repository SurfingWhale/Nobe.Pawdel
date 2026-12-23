import Image from "next/image";
import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <Image src="/brand/nobe-mascot.png" alt="" width={488} height={383} className="h-32 w-auto" />
      <p className="mt-6 font-varsity text-6xl">404</p>
      <h1 className="mt-2 font-display text-3xl uppercase">Bolanya keluar lapangan</h1>
      <p className="mt-3 text-muted">Halaman yang kamu cari gak ada atau udah dipindah.</p>
      <Link href="/" className="mt-8 rounded-full border border-ink/15 bg-ball px-6 py-3 font-extrabold uppercase block-shadow-sm">
        Balik ke beranda
      </Link>
    </section>
  );
}
