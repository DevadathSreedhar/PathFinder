const TIER_STYLE = {
  Dream: { bg: 'bg-clay/10', border: 'border-clay/40', text: 'text-clay-dark', label: 'Dream' },
  Moderate: { bg: 'bg-gold/10', border: 'border-gold/40', text: 'text-[#8a6a1a]', label: 'Moderate' },
  Safe: { bg: 'bg-moss/10', border: 'border-moss/40', text: 'text-moss', label: 'Safe' },
};

export default function CollegeCard({ college, onToggleCompare, isComparing, compareDisabled }) {
  const style = TIER_STYLE[college.tier] || TIER_STYLE.Moderate;

  return (
    <div className={`rounded-2xl border ${style.border} ${style.bg} p-5 flex flex-col gap-3 animate-rise relative`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className={`inline-block text-[10px] uppercase tracking-wide font-medium ${style.text} mb-1.5`}>
            {style.label}
          </span>
          <h3 className="font-display text-lg leading-snug">{college.name}</h3>
          <p className="text-xs text-ink/50 mt-0.5">{college.location} · {college.branch}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <div className="text-[10px] uppercase tracking-wide text-ink/40">Cutoff Rank</div>
          <div className="font-medium">{college.cutoff_rank?.toLocaleString?.() ?? college.cutoff_rank}</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wide text-ink/40">Fees</div>
          <div className="font-medium">{college.annual_fees}</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wide text-ink/40">Avg Placement</div>
          <div className="font-medium">{college.placement_avg}</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wide text-ink/40">Accreditation</div>
          <div className="font-medium">{college.accreditation || '—'}</div>
        </div>
      </div>

      {college.reddit_insights?.length > 0 && (
        <div className="border-t border-ink/10 pt-3 mt-1">
          <div className="text-[10px] uppercase tracking-wide text-ink/40 mb-1.5">From Reddit</div>
          <ul className="text-xs text-ink/65 space-y-1 list-disc list-inside">
            {college.reddit_insights.slice(0, 3).map((bullet, i) => (
              <li key={i}>{bullet}</li>
            ))}
          </ul>
        </div>
      )}

      {onToggleCompare && (
        <button
          type="button"
          onClick={() => onToggleCompare(college)}
          disabled={!isComparing && compareDisabled}
          className={`mt-1 text-xs font-medium rounded-full px-3 py-1.5 self-start border transition-colors ${
            isComparing
              ? 'bg-ink text-paper border-ink'
              : 'border-ink/20 text-ink/60 hover:border-ink/50 disabled:opacity-40 disabled:cursor-not-allowed'
          }`}
        >
          {isComparing ? '✓ Comparing' : 'Add to Compare'}
        </button>
      )}
    </div>
  );
}
