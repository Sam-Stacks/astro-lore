export function PrecisionNotice({ note }: { note: string | null }) {
  if (!note) return null;
  return (
    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
      <p className="font-medium">Precision note</p>
      <p className="mt-1 text-amber-100/80">{note}</p>
    </div>
  );
}
