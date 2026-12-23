"use client";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-sm font-extrabold uppercase tracking-wide">{label}</span>
      {hint ? <span className="ml-2 text-xs text-muted">{hint}</span> : null}
      <div className="mt-1">{children}</div>
    </label>
  );
}

export const inputCls =
  "w-full rounded-xl border border-ink/20 bg-paper px-3 py-2 font-semibold focus:outline-none focus:ring-4 focus:ring-ball";

export function Btn({
  children,
  tone = "primary",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "primary" | "ghost" | "danger" }) {
  const cls =
    tone === "primary"
      ? "bg-nobe text-paper"
      : tone === "danger"
        ? "bg-paper text-red-700"
        : "bg-paper text-ink";
  return (
    <button
      {...rest}
      className={`min-h-10 rounded-full border border-ink/20 px-4 py-1.5 text-sm font-extrabold uppercase sm:px-5 sm:py-2 sm:block-shadow-sm transition-transform hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0 ${cls} ${rest.className ?? ""}`}
    >
      {children}
    </button>
  );
}

export function Panel({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-ink/20 bg-cream p-3 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display text-xl uppercase sm:text-2xl">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
