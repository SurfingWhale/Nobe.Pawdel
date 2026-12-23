/**
 * Semua daftar yang bisa memanjang (event, artikel, peserta, daftar admin)
 * masuk ke kotak ini: tingginya tetap dan scroll di dalam, jadi halaman gak
 * pernah ikut memanjang tanpa ujung. Ukurannya sama di semua layar dan di
 * semua halaman biar konsisten.
 */
export const SCROLLBOX_HEIGHT = "h-[26rem] sm:h-[34rem]";

export default function ScrollBox({
  children,
  label,
  className = "",
  height = SCROLLBOX_HEIGHT,
}: {
  children: React.ReactNode;
  label: string;
  className?: string;
  height?: string;
}) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className={`scrollbox ${height} rounded-3xl border border-ink/20 bg-paper p-3 sm:p-4 focus:outline-none focus-visible:ring-4 focus-visible:ring-ball ${className}`}
    >
      {children}
    </div>
  );
}
