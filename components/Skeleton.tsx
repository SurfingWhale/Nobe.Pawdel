/** Kerangka abu krem dengan bentuk yang sama kayak isi aslinya. */
const Bar = ({ className }: { className: string }) => <span className={`skel shimmer ${className}`} />;

export function Rows({ n }: { n: number }) {
  return (
    <div role="status" className="space-y-4 p-1">
      <span className="sr-only">Memuat</span>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="flex items-center gap-3"><Bar className="h-8 w-8 !rounded-full" /><Bar className={`h-4 ${["w-1/2", "w-2/3", "w-2/5"][i % 3]}`} /></span>
      ))}
    </div>
  );
}

const Card = () => (
  <span className="grid grid-cols-[7rem_1fr] gap-4 sm:grid-cols-[10rem_1fr]">
    <Bar className="aspect-[4/3]" />
    <span className="space-y-2.5 pt-1"><Bar className="h-3 w-24" /><Bar className="h-5 w-full" /><Bar className="h-5 w-3/5" /></span>
  </span>
);

/** Kerangka halaman tujuan, ditampilin selagi datanya di jalan. */
export default function PageSkeleton({ path }: { path: string }) {
  const [, root, slug] = path.split("/");
  if (slug) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-10 sm:px-6">
        <Bar className="h-3 w-28" /><Bar className="h-10 w-full" /><Bar className="h-10 w-2/3" />
        <Bar className="!mt-8 aspect-[4/3] w-full" />
        <Bar className="!mt-8 h-4 w-full" /><Bar className="h-4 w-11/12" /><Bar className="h-4 w-4/5" />
      </div>
    );
  }
  if (!root) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-8 sm:px-6">
        <Bar className="h-10 w-11/12" /><Bar className="h-10 w-4/5" /><Bar className="h-10 w-2/5" />
        <Bar className="arch !mt-8 ml-auto aspect-[4/3] w-4/5 max-w-md" /><Bar className="aspect-[2/1] w-full max-w-2xl" />
      </div>
    );
  }
  return (
    <>
      <div className="h-44 bg-nobe sm:h-72" />
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-12 sm:px-6">
        {root === "klasemen" ? Array.from({ length: 8 }, (_, i) => <Bar key={i} className="h-9 w-full" />) : [0, 1, 2, 3].map((i) => <Card key={i} />)}
      </div>
    </>
  );
}
