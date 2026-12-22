import Image from "next/image";

export default function EmptyState({ title, note }: { title: string; note: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
      <Image src="/brand/nobe-mascot.png" alt="" width={488} height={383} className="h-20 w-auto opacity-90" />
      <p className="font-display text-xl uppercase">{title}</p>
      <p className="max-w-xs text-sm text-muted">{note}</p>
    </div>
  );
}
