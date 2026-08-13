const BRANCH_LABELS = {
  CS: 'Computer Science',
  Electronics: 'Electronics',
  Mechanical: 'Mechanical',
  Civil: 'Civil',
  Medical: 'Medical',
};

export default function ScoreSidebar({ branchScores, overallConfidence }) {
  const entries = Object.entries(branchScores || {}).sort((a, b) => b[1] - a[1]);
  const hasScores = entries.length > 0 && entries.some(([, v]) => v > 0);

  return (
    <aside className="hidden lg:flex flex-col w-72 shrink-0 border-l border-line bg-paper-dim/50 p-6 gap-6 sticky top-0 h-screen overflow-y-auto scrollbar-thin">
      <div>
        <h2 className="font-display text-lg mb-1">Live Read</h2>
        <p className="text-xs text-ink/50">Updates as we talk</p>
      </div>

      <div>
        <div className="flex justify-between items-baseline mb-2">
          <span className="text-xs uppercase tracking-wide text-ink/50">Overall confidence</span>
          <span className="font-display text-2xl">{Math.round((overallConfidence || 0) * 100)}%</span>
        </div>
        <div className="h-1.5 rounded-full bg-paper overflow-hidden">
          <div
            className="h-full bg-ink transition-all duration-700 ease-out"
            style={{ width: `${Math.round((overallConfidence || 0) * 100)}%` }}
          />
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {!hasScores && (
          <p className="text-sm text-ink/40 italic">Scores will appear once we get to know your interests.</p>
        )}
        {entries.map(([branch, score]) => (
          <div key={branch} className="animate-rise">
            <div className="flex justify-between text-sm mb-1">
              <span className="text-ink/80">{BRANCH_LABELS[branch] || branch}</span>
              <span className="font-medium text-ink/60">{Math.round((score || 0) * 100)}%</span>
            </div>
            <div className="h-2 rounded-full bg-paper overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700 ease-out"
                style={{
                  width: `${Math.round((score || 0) * 100)}%`,
                  backgroundColor:
                    branch === 'CS' ? '#c4632f' :
                    branch === 'Electronics' ? '#2d3b55' :
                    branch === 'Mechanical' ? '#4a5d3a' :
                    branch === 'Civil' ? '#d4a635' : '#7d4f8c',
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
