import useStore from '../store/useStore';

export default function Landing() {
  const startNewSession = useStore((s) => s.startNewSession);
  const isLoading = useStore((s) => s.isLoading);
  const error = useStore((s) => s.error);
  const openHistory = useStore((s) => s.openHistory);

  const handleStart = () => {
    if (isLoading) return;
    startNewSession();
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 relative overflow-hidden texture-grain">
      {/* Decorative compass-like rings */}
      <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full border border-line opacity-60" />
      <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full border border-line opacity-40" />
      <div className="absolute -bottom-32 -left-32 w-80 h-80 rounded-full border border-clay/20" />

      <div className="relative max-w-xl w-full text-center animate-rise">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-line bg-paper-dim text-xs tracking-wide uppercase text-ink/60 mb-8">
          <span className="w-1.5 h-1.5 rounded-full bg-moss" />
          AI Career Counsellor for Indian Engineering Students
        </div>

        <h1 className="font-display text-5xl sm:text-6xl leading-[1.05] mb-5 text-ink">
          Find the branch <br />
          that finds <span className="italic text-clay">you</span>.
        </h1>

        <p className="text-ink/65 text-lg leading-relaxed mb-10 max-w-md mx-auto">
          A short, honest conversation — not a quiz — to match your interests
          and JEE rank with the right engineering branch and colleges.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <button
            type="button"
            onClick={handleStart}
            disabled={isLoading}
            aria-busy={isLoading}
            className="group relative inline-flex items-center justify-center gap-3 px-9 py-4 rounded-full bg-ink text-paper font-medium text-base tracking-wide transition-all duration-300 hover:bg-clay-dark disabled:opacity-60 disabled:cursor-not-allowed shadow-[0_8px_24px_-8px_rgba(20,17,15,0.5)] hover:shadow-[0_12px_32px_-8px_rgba(196,99,47,0.5)] hover:-translate-y-0.5 cursor-pointer"
          >
            {isLoading ? (
              <>
                <span className="w-2 h-2 rounded-full bg-paper animate-pulse-soft" />
                Starting your session…
              </>
            ) : (
              <>
                Start Session
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="transition-transform group-hover:translate-x-1">
                  <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={openHistory}
            className="inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-full border border-line bg-paper text-ink hover:bg-paper-dim/40 font-medium text-base tracking-wide transition-all duration-300 hover:-translate-y-0.5 shadow-sm hover:shadow-md cursor-pointer"
          >
            <span>👤</span>
            View Saved Profiles
          </button>
        </div>

        {error && (
          <div className="mt-6 mx-auto max-w-sm rounded-xl border border-clay/30 bg-clay/10 px-4 py-3 text-sm text-clay-dark text-left">
            <strong className="block mb-0.5">Couldn't start session</strong>
            {error}
            <div className="text-xs text-ink/50 mt-1">
              Check that the backend is running at the expected URL and try again.
            </div>
          </div>
        )}

        <p className="mt-8 text-xs text-ink/40 tracking-wide">
          Takes about 5–7 minutes · No sign-up required
        </p>
      </div>
    </div>
  );
}
