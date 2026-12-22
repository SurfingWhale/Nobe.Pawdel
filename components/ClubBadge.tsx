/** Badge bulat ala patch merch: teks melingkar + maskot di tengah. */
export default function ClubBadge({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 240" className={className} role="img" aria-label="Badge NOBE Pawdel Club">
      <defs>
        <path id="badge-ring" d="M120,120 m-88,0 a88,88 0 1,1 176,0 a88,88 0 1,1 -176,0" />
      </defs>
      <circle cx="120" cy="120" r="116" fill="#141414" />
      <circle cx="120" cy="120" r="108" fill="#109b58" stroke="#fbfaf5" strokeWidth="3" />
      <circle cx="120" cy="120" r="66" fill="#fbfaf5" />
      <text fill="#fbfaf5" fontSize="17" fontWeight="800" letterSpacing="5" style={{ fontFamily: "var(--font-archivo)" }}>
        <textPath href="#badge-ring" startOffset="0">
          NOBE PAWDEL CLUB ✦ NOW BEGIN PADEL ✦
        </textPath>
      </text>
      <image href="/brand/nobe-mascot.png" x="66" y="74" width="108" height="85" />
      <text x="120" y="176" textAnchor="middle" fill="#141414" fontSize="13" style={{ fontFamily: "var(--font-graduate)" }}>
        EST. 2026
      </text>
    </svg>
  );
}
