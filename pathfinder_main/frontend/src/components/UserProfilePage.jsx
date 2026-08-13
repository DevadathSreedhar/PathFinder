import { useState } from 'react';
import useStore from '../store/useStore';

export default function UserProfilePage() {
  const history = useStore((s) => s.history);
  const deleteHistoryItem = useStore((s) => s.deleteHistoryItem);
  const [selectedId, setSelectedId] = useState(history[0]?.id || null);

  const selectedProfile = history.find((p) => p.id === selectedId) || history[0];

  const handleDelete = (e, id) => {
    e.stopPropagation();
    deleteHistoryItem(id);
    if (selectedId === id) {
      const remaining = history.filter((h) => h.id !== id);
      setSelectedId(remaining[0]?.id || null);
    }
  };

  if (!history || history.length === 0) {
    return (
      <div className="max-w-2xl mx-auto w-full px-6 py-12 text-center animate-rise">
        <div className="w-16 h-16 rounded-full bg-paper-dim/80 border border-line flex items-center justify-center text-3xl mx-auto mb-6">
          👤
        </div>
        <h2 className="font-display text-2xl mb-3 text-ink">No Saved Profiles Yet</h2>
        <p className="text-ink/65 text-sm max-w-sm mx-auto mb-8">
          Once you complete a career counselling session, your profile, recommended branch, colleges, and chat history will be stored here.
        </p>
      </div>
    );
  }

  const activeProfile = selectedProfile || history[0];

  return (
    <div className="max-w-6xl mx-auto w-full px-6 py-8 flex flex-col md:flex-row gap-8 animate-rise">
      {/* Sidebar List of Profiles */}
      <div className="w-full md:w-80 shrink-0 space-y-3">
        <h3 className="text-xs uppercase tracking-wider text-ink/50 font-bold mb-4">Saved Student Profiles</h3>
        <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1 scrollbar-thin">
          {history.map((p) => {
            const isSelected = activeProfile?.id === p.id;
            return (
              <div
                key={p.id}
                onClick={() => setSelectedId(p.id)}
                className={`p-4 rounded-2xl border transition-all duration-300 cursor-pointer relative group flex justify-between items-start ${
                  isSelected
                    ? 'bg-ink border-ink text-paper shadow-sm'
                    : 'bg-paper hover:bg-paper-dim/40 border-line text-ink'
                }`}
              >
                <div>
                  <h4 className="text-sm font-semibold truncate max-w-[150px]">
                    {p.studentName}
                  </h4>
                  <p className={`text-[10px] ${isSelected ? 'text-paper/60' : 'text-ink/50'} mt-1`}>
                    {p.date} · {p.recommendedBranch}
                  </p>
                  <p className={`text-[11px] font-medium mt-2 flex items-center gap-1 ${isSelected ? 'text-paper/80' : 'text-clay-dark'}`}>
                    <span>Match:</span>
                    <span>{Math.round((p.confidence || 0.85) * 100)}%</span>
                  </p>
                </div>
                <button
                  onClick={(e) => handleDelete(e, p.id)}
                  aria-label="Delete profile"
                  className={`p-1.5 rounded-lg border text-xs opacity-0 group-hover:opacity-100 transition-all ${
                    isSelected
                      ? 'border-paper/20 hover:bg-paper/10 text-paper'
                      : 'border-line hover:bg-clay/10 text-clay hover:border-clay/30'
                  }`}
                >
                  ✕
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Profile Report */}
      {activeProfile && (
        <div className="flex-1 bg-paper border border-line rounded-3xl p-6 sm:p-8 space-y-8 shadow-sm">
          {/* Header Card */}
          <div className="border-b border-line pb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <span className="text-xs uppercase tracking-widest text-clay font-bold">Counselling Recommendation</span>
              <h2 className="font-display text-3xl text-ink mt-1">{activeProfile.studentName}</h2>
              <p className="text-xs text-ink/50 mt-1">Saved on {activeProfile.date}</p>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <span className="text-[10px] uppercase tracking-wider text-ink/50">Recommended Discipline</span>
              <div className="font-display text-2xl text-ink font-semibold mt-0.5">
                {activeProfile.recommendedBranch} Engineering
              </div>
              <div className="flex items-center sm:justify-end gap-2 mt-1">
                <span className="text-xs text-ink/60">NLP Match Confidence:</span>
                <span className="text-xs font-bold text-clay-dark">{Math.round((activeProfile.confidence || 0.85) * 100)}%</span>
              </div>
            </div>
          </div>

          {/* Academic Profile Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 bg-paper-dim/30 border border-line/60 rounded-2xl p-4">
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-ink/50">JEE Main Rank</span>
              <span className="text-sm font-semibold text-ink">{activeProfile.jeeMainRank ? activeProfile.jeeMainRank.toLocaleString() : (activeProfile.rank ? activeProfile.rank.toLocaleString() : 'N/A')}</span>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-ink/50">JEE Advanced Rank</span>
              <span className="text-sm font-semibold text-ink">{activeProfile.jeeAdvancedRank ? activeProfile.jeeAdvancedRank.toLocaleString() : 'N/A'}</span>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-ink/50">KCET Rank</span>
              <span className="text-sm font-semibold text-ink">{activeProfile.kcetRank ? activeProfile.kcetRank.toLocaleString() : 'N/A'}</span>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-ink/50">Budget Constraint</span>
              <span className="text-sm font-semibold text-ink">{activeProfile.budget ? `₹${activeProfile.budget}L / year` : 'None'}</span>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-ink/50">Preferred Location</span>
              <span className="text-sm font-semibold text-ink">{activeProfile.location || 'Pan India'}</span>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-ink/50">Status</span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-moss-light mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-moss" />
                Finalized
              </span>
            </div>
          </div>

          {/* College Recommendations */}
          <div>
            <h4 className="font-display text-lg text-ink mb-4">Recommended Colleges</h4>
            {activeProfile.report?.colleges && Object.values(activeProfile.report.colleges).some(list => list && list.length > 0) ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {Object.entries(activeProfile.report.colleges).flatMap(([tier, list]) => 
                  (list || []).map((college, idx) => {
                    let tierColor = 'bg-paper border-line text-ink';
                    if (tier === 'Dream') tierColor = 'bg-purple/10 border-purple/20 text-purple';
                    if (tier === 'Moderate') tierColor = 'bg-amber/10 border-amber/20 text-amber-800';
                    if (tier === 'Safe') tierColor = 'bg-moss/10 border-moss/20 text-moss-light';

                    return (
                      <div key={`${tier}-${idx}`} className="p-4 border border-line rounded-2xl bg-paper-dim/20 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h5 className="text-xs font-bold text-ink leading-snug">{college.name}</h5>
                          <span className={`text-[9px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full border ${tierColor}`}>
                            {tier}
                          </span>
                        </div>
                        <p className="text-[11px] text-ink/60">Location: {college.location}</p>
                        <p className="text-[11px] text-ink/60">Cutoff: Rank {college.cutoff_rank ? college.cutoff_rank.toLocaleString() : (college.cutoff ? college.cutoff.toLocaleString() : 'N/A')}</p>
                        <p className="text-[11px] text-ink/60">Annual Fee: {college.annual_fees || (college.fee_lakh ? `₹${college.fee_lakh}L` : 'N/A')}</p>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <div className="text-xs text-ink/50 border border-dashed border-line rounded-2xl p-4 text-center">
                No specific college recommendations generated for this session.
              </div>
            )}
          </div>

          {/* Past Chat Log */}
          <div className="space-y-3">
            <h4 className="font-display text-lg text-ink">Past Counselling Chat Log</h4>
            <div className="max-h-[30vh] overflow-y-auto border border-line rounded-2xl p-4 bg-paper-dim/15 space-y-3 scrollbar-thin text-xs">
              {activeProfile.messages && activeProfile.messages.map((m, idx) => {
                const isUser = m.role === 'user';
                return (
                  <div key={idx} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] rounded-2xl p-3 leading-relaxed ${
                      isUser
                        ? 'bg-ink text-paper rounded-tr-none'
                        : 'bg-paper border border-line rounded-tl-none text-ink/90'
                    }`}>
                      <p>{m.content}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
