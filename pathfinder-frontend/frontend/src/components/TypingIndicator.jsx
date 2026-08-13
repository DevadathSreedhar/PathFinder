export default function TypingIndicator() {
  return (
    <div className="flex justify-start animate-rise">
      <div className="bg-paper-dim border border-line rounded-2xl rounded-bl-sm px-4 py-3.5 flex gap-1.5 items-center">
        <span className="w-1.5 h-1.5 rounded-full bg-ink/40 animate-pulse-soft" style={{ animationDelay: '0ms' }} />
        <span className="w-1.5 h-1.5 rounded-full bg-ink/40 animate-pulse-soft" style={{ animationDelay: '160ms' }} />
        <span className="w-1.5 h-1.5 rounded-full bg-ink/40 animate-pulse-soft" style={{ animationDelay: '320ms' }} />
      </div>
    </div>
  );
}
