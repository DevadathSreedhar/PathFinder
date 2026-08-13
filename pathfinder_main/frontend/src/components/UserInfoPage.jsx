import { useState, useEffect } from 'react';
import useStore from '../store/useStore';

export default function UserInfoPage() {
  const studentName = useStore((s) => s.studentName);
  const jeeMainRank = useStore((s) => s.jeeMainRank);
  const jeeAdvancedRank = useStore((s) => s.jeeAdvancedRank);
  const kcetRank = useStore((s) => s.kcetRank);
  const studentBudget = useStore((s) => s.studentBudget);
  const studentLocation = useStore((s) => s.studentLocation);
  const updateStudentInfo = useStore((s) => s.updateStudentInfo);
  const isLoading = useStore((s) => s.isLoading);
  const error = useStore((s) => s.error);

  const [name, setName] = useState(studentName);
  const [jeeMain, setJeeMain] = useState(jeeMainRank);
  const [jeeAdvanced, setJeeAdvanced] = useState(jeeAdvancedRank);
  const [kcet, setKcet] = useState(kcetRank);
  const [budget, setBudget] = useState(studentBudget);
  const [location, setLocation] = useState(studentLocation);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    setName(studentName);
    setJeeMain(jeeMainRank);
    setJeeAdvanced(jeeAdvancedRank);
    setKcet(kcetRank);
    setBudget(studentBudget);
    setLocation(studentLocation);
  }, [studentName, jeeMainRank, jeeAdvancedRank, kcetRank, studentBudget, studentLocation]);

  const handleSync = async (e) => {
    e.preventDefault();
    setSuccess(false);
    await updateStudentInfo({
      studentName: name,
      jeeMainRank: jeeMain,
      jeeAdvancedRank: jeeAdvanced,
      kcetRank: kcet,
      studentBudget: budget,
      studentLocation: location,
    });
    setSuccess(true);
    setTimeout(() => setSuccess(false), 3000);
  };

  return (
    <div className="max-w-2xl mx-auto w-full px-6 py-8 animate-rise">
      <div className="mb-8">
        <h2 className="font-display text-3xl mb-2 text-ink">Academic & Preference Profile</h2>
        <p className="text-ink/65 text-sm">
          Keep your details updated. The AI counsellor uses these parameters to tailor the conversation and college recommendations in real-time.
        </p>
      </div>

      <form onSubmit={handleSync} className="bg-paper-dim/40 border border-line rounded-3xl p-6 sm:p-8 backdrop-blur-md shadow-sm space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Student Name */}
          <div className="space-y-2">
            <label htmlFor="name-input" className="block text-xs uppercase tracking-wider text-ink/60 font-semibold">
              Student Name
            </label>
            <input
              id="name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Aarav Sharma"
              className="w-full rounded-2xl border border-line bg-paper px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-clay/35 transition-all"
            />
          </div>

          {/* JEE Main Rank */}
          <div className="space-y-2">
            <label htmlFor="jee-main-input" className="block text-xs uppercase tracking-wider text-ink/60 font-semibold">
              JEE Main Rank
            </label>
            <input
              id="jee-main-input"
              type="number"
              value={jeeMain}
              onChange={(e) => setJeeMain(e.target.value)}
              placeholder="e.g. 15420"
              min="1"
              max="1000000"
              className="w-full rounded-2xl border border-line bg-paper px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-clay/35 transition-all"
            />
          </div>

          {/* JEE Advanced Rank */}
          <div className="space-y-2">
            <label htmlFor="jee-adv-input" className="block text-xs uppercase tracking-wider text-ink/60 font-semibold">
              JEE Advanced Rank (if taken)
            </label>
            <input
              id="jee-adv-input"
              type="number"
              value={jeeAdvanced}
              onChange={(e) => setJeeAdvanced(e.target.value)}
              placeholder="e.g. 4500"
              min="1"
              max="1000000"
              className="w-full rounded-2xl border border-line bg-paper px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-clay/35 transition-all"
            />
          </div>

          {/* KCET Rank */}
          <div className="space-y-2">
            <label htmlFor="kcet-input" className="block text-xs uppercase tracking-wider text-ink/60 font-semibold">
              KCET Rank (if taken)
            </label>
            <input
              id="kcet-input"
              type="number"
              value={kcet}
              onChange={(e) => setKcet(e.target.value)}
              placeholder="e.g. 8500"
              min="1"
              max="1000000"
              className="w-full rounded-2xl border border-line bg-paper px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-clay/35 transition-all"
            />
          </div>

          {/* Budget */}
          <div className="space-y-2">
            <label htmlFor="budget-input" className="block text-xs uppercase tracking-wider text-ink/60 font-semibold">
              Annual Budget Limit (Lakhs)
            </label>
            <input
              id="budget-input"
              type="number"
              step="0.5"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="e.g. 4.5 (Lakhs/year)"
              className="w-full rounded-2xl border border-line bg-paper px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-clay/35 transition-all"
            />
          </div>

          {/* Preferred Location */}
          <div className="space-y-2">
            <label htmlFor="location-input" className="block text-xs uppercase tracking-wider text-ink/60 font-semibold">
              Preferred Location / State
            </label>
            <input
              id="location-input"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Karnataka, Delhi NCR"
              className="w-full rounded-2xl border border-line bg-paper px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-clay/35 transition-all"
            />
          </div>
        </div>

        {error && (
          <div className="text-xs text-clay bg-clay/10 border border-clay/20 p-3 rounded-xl">
            {error}
          </div>
        )}

        {success && (
          <div className="text-xs text-moss-light bg-moss/10 border border-moss/20 p-3 rounded-xl flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-moss animate-ping" />
            Profile synced successfully! The chatbot has updated its recommendation context.
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-4 px-6 rounded-2xl bg-ink text-paper font-medium text-sm tracking-wide transition-all duration-300 hover:bg-clay-dark disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer shadow-md hover:shadow-lg"
        >
          {isLoading ? (
            <>
              <span className="w-2 h-2 rounded-full bg-paper animate-pulse" />
              Syncing with counsellor...
            </>
          ) : (
            <>
              Sync with Chatbot
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <path d="M13.5 8a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0z" stroke="currentColor" strokeWidth="1.5" />
                <path d="M12 8l-2-2m2 2l-2 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </>
          )}
        </button>
      </form>
    </div>
  );
}
