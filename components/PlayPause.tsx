export default function PlayPause({ on, onClick, className = "" }: { on: boolean; onClick: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={on ? "Jeda geseran otomatis" : "Jalanin geseran otomatis"} className={`grid h-11 w-11 place-items-center rounded-full ${className}`}>
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
        {on ? <path d="M3 2h3.500v12H3zM9.500 2H13v12H9.500z" /> : <path d="M4 2l10 6-10 6z" />}
      </svg>
    </button>
  );
}
