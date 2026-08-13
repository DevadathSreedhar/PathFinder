import useStore from '../store/useStore';

const ROWS = [
  { key: 'tier', label: 'Tier' },
  { key: 'location', label: 'Location' },
  { key: 'cutoff_rank', label: 'Cutoff Rank' },
  { key: 'annual_fees', label: 'Fees' },
  { key: 'placement_avg', label: 'Avg Placement' },
  { key: 'accreditation', label: 'Accreditation' },
];

export default function CompareMode() {
  const compareColleges = useStore((s) => s.compareColleges);
  const clearCompare = useStore((s) => s.clearCompare);

  if (compareColleges.length < 2) return null;

  const [a, b] = compareColleges;

  return (
    <section className="rounded-2xl border border-ink/15 bg-ink text-paper p-6 animate-rise">
      <div className="flex items-center justify-between mb-5">
        <h3 className="font-display text-xl">Side by Side</h3>
        <button onClick={clearCompare} className="text-xs underline text-paper/60 hover:text-paper">
          Clear
        </button>
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] gap-x-4 gap-y-3 items-center text-sm">
        <div className="font-display text-base">{a.name}</div>
        <div />
        <div className="font-display text-base text-right">{b.name}</div>

        {ROWS.map((row) => (
          <FragmentRow key={row.key} a={a[row.key]} b={b[row.key]} label={row.label} />
        ))}
      </div>
    </section>
  );
}

function FragmentRow({ a, b, label }) {
  return (
    <>
      <div className="text-paper/80">{String(a ?? '—')}</div>
      <div className="text-[10px] uppercase tracking-wide text-paper/40 text-center px-2">{label}</div>
      <div className="text-paper/80 text-right">{String(b ?? '—')}</div>
    </>
  );
}
