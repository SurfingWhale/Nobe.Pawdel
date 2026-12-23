/**
 * Tulisan stiker "YUK MAIN!": huruf gede miring-miring, badan tebal ke bawah,
 * dan pinggiran putih kayak stiker potong. Semua lapisan pakai huruf yang sama.
 */
const LETTERS = [
  { c: "Y", x: 52, y: 92, s: 92, r: -6 },
  { c: "U", x: 126, y: 84, s: 78, r: 4 },
  { c: "K", x: 194, y: 94, s: 96, r: -3 },
  { c: "M", x: 10, y: 186, s: 98, r: -4 },
  { c: "A", x: 102, y: 180, s: 82, r: 5 },
  { c: "I", x: 178, y: 184, s: 94, r: -4 },
  { c: "N", x: 212, y: 180, s: 80, r: 3 },
  { c: "!", x: 283, y: 190, s: 108, r: 7 },
];
const DEPTH = [48, 42, 36, 30, 24, 18, 12, 6, 0];

export default function Sticker({ className }: { className?: string }) {
  return (
    <svg viewBox="-14 -8 358 272" className={className} aria-hidden>
      <defs>
        <g id="stiker-huruf" style={{ fontFamily: "var(--font-sans)", fontWeight: 900 }}>
          {LETTERS.map((l) => (
            <text key={l.c} x={l.x} y={l.y} fontSize={l.s} transform={`rotate(${l.r} ${l.x + l.s / 3} ${l.y - l.s / 3})`}>{l.c}</text>
          ))}
        </g>
      </defs>
      <g strokeLinejoin="round" strokeLinecap="round">
        <g fill="#fbfaf5" stroke="#fbfaf5" strokeWidth="38">{DEPTH.map((d) => <use key={d} href="#stiker-huruf" y={d} />)}</g>
        <g fill="#0b6e3f" stroke="#0b6e3f" strokeWidth="25">{DEPTH.map((d) => <use key={d} href="#stiker-huruf" y={d} />)}</g>
        <use href="#stiker-huruf" fill="#109b58" stroke="#109b58" strokeWidth="25" />
      </g>
      <use href="#stiker-huruf" fill="#fbfaf5" />
    </svg>
  );
}
