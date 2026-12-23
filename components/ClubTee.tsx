import { WORDMARK_PATH, WORDMARK_W } from "./Wordmark";

/** Kaos club, gaya merch: blok warna + wordmark NOBE di dada. */
export default function ClubTee({
  body = "#109b58",
  ink = "#fbfaf5",
  trim = "#141414",
  number = "",
  className = "",
  label,
}: {
  body?: string;
  ink?: string;
  trim?: string;
  number?: string;
  className?: string;
  label: string;
}) {
  return (
    <svg viewBox="0 0 260 260" className={className} role="img" aria-label={label}>
      <path
        d="M88 22 L60 30 L14 64 L36 110 L62 98 L62 236 L198 236 L198 98 L224 110 L246 64 L200 30 L172 22 C164 40 148 50 130 50 C112 50 96 40 88 22 Z"
        fill={body}
        stroke={trim}
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <path d="M88 22 C96 40 112 50 130 50 C148 50 164 40 172 22" fill="none" stroke={trim} strokeWidth="10" />
      <path d="M14 64 L36 110" stroke={ink} strokeWidth="8" />
      <path d="M246 64 L224 110" stroke={ink} strokeWidth="8" />
      <path d={WORDMARK_PATH} fill={ink} fillRule="evenodd" transform={`translate(72 109) scale(${116 / WORDMARK_W})`} />
      <text x="130" y="150" textAnchor="middle" fill={ink} fontSize="11" fontWeight="800" letterSpacing="3" style={{ fontFamily: "var(--font-archivo)" }}>
        PAWDEL CLUB
      </text>
      {number ? (
        <text x="130" y="212" textAnchor="middle" fill={ink} fontSize="44" style={{ fontFamily: "var(--font-graduate)" }}>
          {number}
        </text>
      ) : null}
    </svg>
  );
}
