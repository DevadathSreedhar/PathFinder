import useStore from '../store/useStore';
import CollegeCard from './CollegeCard';
import WhatIfSimulator from './WhatIfSimulator';
import CompareMode from './CompareMode';

const TIER_ORDER = ['Dream', 'Moderate', 'Safe'];

export default function Results() {
  const report = useStore((s) => s.report);
  const restart = useStore((s) => s.restart);
  const compareColleges = useStore((s) => s.compareColleges);
  const toggleCompare = useStore((s) => s.toggleCompare);

  if (!report) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-ink/50">No report available.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen texture-grain">

      <main className="max-w-5xl mx-auto px-6 py-10 flex flex-col gap-10">
        {/* Summary */}
        <section className="animate-rise">
          <span className="inline-block text-xs uppercase tracking-wide text-clay font-medium mb-2">
            Your Best-Fit Branch
          </span>
          <h1 className="font-display text-4xl sm:text-5xl mb-4">{report.recommended_branch} Engineering</h1>
          <p className="text-ink/65 leading-relaxed max-w-2xl">{report.branch_summary}</p>

          <div className="flex flex-wrap gap-6 mt-6 text-sm">
            {report.jee_main_rank && <Stat label="JEE Main Rank" value={report.jee_main_rank.toLocaleString()} />}
            {report.jee_advanced_rank && <Stat label="JEE Advanced Rank" value={report.jee_advanced_rank.toLocaleString()} />}
            {report.kcet_rank && <Stat label="KCET Rank" value={report.kcet_rank.toLocaleString()} />}
            {!report.jee_main_rank && !report.jee_advanced_rank && !report.kcet_rank && (
              <Stat label="JEE / State Rank" value={report.student_rank?.toLocaleString() || '—'} />
            )}
            <Stat label="Budget" value={report.budget_lakh ? `₹${report.budget_lakh}L` : 'Open'} />
            <Stat label="Location" value={report.preferred_location || 'Anywhere'} />
            <Stat label="Confidence" value={`${Math.round((report.confidence || 0) * 100)}%`} />
            <Stat label="Total Matches" value={report.total_colleges} />
          </div>
        </section>

        <CompareMode />

        {/* Colleges grouped by tier */}
        {TIER_ORDER.map((tier) => {
          const colleges = report.colleges?.[tier] || [];
          if (colleges.length === 0) return null;
          return (
            <section key={tier}>
              <h2 className="font-display text-2xl mb-1">{tier} Colleges</h2>
              <p className="text-sm text-ink/50 mb-5">
                {tier === 'Dream' && 'A reach — above your current rank, worth aiming for.'}
                {tier === 'Moderate' && 'A solid match for your current rank.'}
                {tier === 'Safe' && 'High likelihood of admission at your rank.'}
              </p>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {colleges.map((c) => (
                  <CollegeCard
                    key={c.id}
                    college={c}
                    onToggleCompare={toggleCompare}
                    isComparing={!!compareColleges.find((x) => x.name === c.name)}
                    compareDisabled={compareColleges.length >= 2}
                  />
                ))}
              </div>
            </section>
          );
        })}

        <WhatIfSimulator />
      </main>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wide text-ink/40 mb-0.5">{label}</div>
      <div className="font-display text-lg">{value}</div>
    </div>
  );
}
