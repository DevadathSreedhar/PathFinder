import { useEffect, useRef, useState } from 'react';
import useStore from '../store/useStore';
import ChatMessage from './ChatMessage';
import TypingIndicator from './TypingIndicator';
import ScoreSidebar from './ScoreSidebar';

export default function ChatWindow() {
  const messages = useStore((s) => s.messages);
  const isLoading = useStore((s) => s.isLoading);
  const error = useStore((s) => s.error);
  const branchScores = useStore((s) => s.branchScores);
  const overallConfidence = useStore((s) => s.overallConfidence);
  const sendUserMessage = useStore((s) => s.sendUserMessage);
  const restart = useStore((s) => s.restart);
  const clearError = useStore((s) => s.clearError);

  const [input, setInput] = useState('');
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [isLoading]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || isLoading) return;
    setInput('');
    sendUserMessage(text);
  };

  return (
    <div className="flex w-full min-h-screen">
      <div className="flex-1 flex flex-col max-w-3xl mx-auto w-full">
        {/* Header */}
        <header className="flex items-center justify-between px-6 py-4 border-b border-line sticky top-0 bg-paper/90 backdrop-blur-sm z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-ink flex items-center justify-center text-paper text-xs font-display">P</div>
            <span className="font-display text-base">Pathfinder</span>
          </div>
          <button
            type="button"
            onClick={restart}
            className="text-xs uppercase tracking-wide text-ink/50 hover:text-clay transition-colors"
          >
            Restart
          </button>
        </header>

        {/* Mobile score strip */}
        <div className="lg:hidden px-6 py-3 border-b border-line flex items-center gap-3 overflow-x-auto scrollbar-thin">
          <span className="text-xs uppercase tracking-wide text-ink/50 shrink-0">Confidence</span>
          <div className="h-1.5 flex-1 min-w-[80px] rounded-full bg-paper-dim overflow-hidden">
            <div
              className="h-full bg-ink transition-all duration-700"
              style={{ width: `${Math.round((overallConfidence || 0) * 100)}%` }}
            />
          </div>
          <span className="text-xs font-medium shrink-0">{Math.round((overallConfidence || 0) * 100)}%</span>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-4 scrollbar-thin">
          {messages.map((m) => (
            <ChatMessage key={m.id} role={m.role} content={m.content} />
          ))}
          {isLoading && <TypingIndicator />}

          {error && (
            <div className="self-center max-w-md text-center rounded-xl border border-clay/30 bg-clay/10 px-4 py-3 text-sm text-clay-dark">
              <strong className="block mb-0.5">Something went wrong</strong>
              {error}
              <button onClick={clearError} className="block mx-auto mt-2 text-xs underline text-ink/50">
                Dismiss
              </button>
            </div>
          )}
        </div>

        {/* Input */}
        <form onSubmit={handleSubmit} className="border-t border-line p-4 flex gap-3 items-end bg-paper">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder="Type your answer…"
            rows={1}
            disabled={isLoading}
            className="flex-1 resize-none rounded-2xl border border-line bg-paper-dim/60 px-4 py-3 text-[15px] leading-relaxed focus:outline-none focus:ring-2 focus:ring-ink/20 disabled:opacity-60 max-h-32"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="shrink-0 w-11 h-11 rounded-full bg-ink text-paper flex items-center justify-center transition-all hover:bg-clay-dark disabled:opacity-40 disabled:cursor-not-allowed"
            aria-label="Send message"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </form>
      </div>

      <ScoreSidebar branchScores={branchScores} overallConfidence={overallConfidence} />
    </div>
  );
}
