import { useState } from 'react';
import useStore from '../store/useStore';
import CollegeCard from './CollegeCard';

export default function WhatIfSimulator() {
  const report = useStore((s) => s.report);
  const runWhatIf = useStore((s) => s.runWhatIf);
  const whatIfResult = useStore((s) => s.whatIfResult);
  const whatIfLoading = useStore((s) => s.whatIfLoading);

  const baseRank = report?.student_rank || 10000;
  const [rank, setRank] = useState(baseRank);

  const handleChange = (e) => {
    const val = Number(e.target.value);
    setRank(val);
  };

  const handleCommit = () => {
    runWhatIf(rank);
  };

  return (
    <section className="rounded-2xl border border-line bg-paper-dim/40 p-6">
      <h3 className="font-display text-xl mb-1">What-If Simulator</h3>
      <p className="text-sm text-ink/55 mb-5">Drag the slider to see how your options change with a different rank.</p>

      <div className="flex items-center gap-4 mb-2">
        <input
          type="range"
          min={1}
          max={200000}
          step={100}
          value={rank}
          onChange={handleChange}
          onMouseUp={handleCommit}
          onTouchEnd={handleCommit}
          className="flex-1 accent-clay"
        />
        <span className="font-display text-lg w-24 text-right">{rank.toLocaleString()}</span>
      </div>
      <button
        type="button"
        onClick={handleCommit}
        className="text-xs underline text-ink/50 hover:text-clay mb-5"
      >
        Recalculate
      </button>

      {whatIfLoading && <p className="text-sm text-ink/50 animate-pulse-soft">Recalculating…</p>}

      {whatIfResult && !whatIfLoading && (
        <div>
          <p className="text-sm text-ink/60 mb-4">
            At rank <strong>{whatIfResult.hypothetical_rank.toLocaleString()}</strong>, you'd have{' '}
            <strong>{whatIfResult.total_colleges}</strong> matching colleges.
          </p>
          <div className="grid sm:grid-cols-2 gap-4">
            {['Dream', 'Moderate', 'Safe'].flatMap((tier) =>
              (whatIfResult.colleges?.[tier] || []).slice(0, 2).map((c) => (
                <CollegeCard key={c.id} college={c} />
              ))
            )}
          </div>
        </div>
      )}
    </section>
  );
}
