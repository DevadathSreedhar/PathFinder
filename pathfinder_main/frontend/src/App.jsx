import useStore from './store/useStore';
import Landing from './components/Landing';
import ChatWindow from './components/ChatWindow';
import Results from './components/Results';
import UserInfoPage from './components/UserInfoPage';
import StreamSummariesPage from './components/StreamSummariesPage';
import UserProfilePage from './components/UserProfilePage';

export default function App() {
  const phase = useStore((s) => s.phase);
  const currentTab = useStore((s) => s.currentTab);
  const setTab = useStore((s) => s.setTab);
  const restart = useStore((s) => s.restart);

  if (phase === 'landing') return <Landing />;

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-paper w-full">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-paper-dim/60 border-r border-line p-6 justify-between shrink-0 h-screen sticky top-0">
        <div className="space-y-8">
          {/* Logo & Brand */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-ink flex items-center justify-center text-paper text-sm font-display shadow-md">P</div>
            <span className="font-display text-lg font-semibold tracking-wide">Pathfinder</span>
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-col gap-1">
            <NavLink
              active={currentTab === 'chat'}
              onClick={() => setTab('chat')}
              icon="💬"
              label="Counsellor Chat"
            />
            <NavLink
              active={currentTab === 'info'}
              onClick={() => setTab('info')}
              icon="👤"
              label="Student Info"
            />
            <NavLink
              active={currentTab === 'streams'}
              onClick={() => setTab('streams')}
              icon="📚"
              label="Stream Summaries"
            />
            <NavLink
              active={currentTab === 'profile'}
              onClick={() => setTab('profile')}
              icon="🗂️"
              label="Saved Profiles"
            />
          </nav>
        </div>

        {/* Bottom actions */}
        <button
          onClick={restart}
          className="w-full py-3 px-4 rounded-xl border border-line hover:border-clay/40 bg-paper hover:bg-clay/5 text-xs font-semibold uppercase tracking-wider text-ink/60 hover:text-clay-dark transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>🔄</span> Restart Session
        </button>
      </aside>

      {/* Mobile Top Bar */}
      <header className="md:hidden flex items-center justify-between px-6 py-4 border-b border-line bg-paper/95 sticky top-0 z-40 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-ink flex items-center justify-center text-paper text-xs font-display">P</div>
          <span className="font-display text-base font-semibold">Pathfinder</span>
        </div>
        <button
          onClick={restart}
          className="text-[10px] font-bold uppercase tracking-wider text-clay border border-clay/20 px-3 py-1.5 rounded-xl hover:bg-clay/5 transition-colors"
        >
          Restart
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-h-[calc(100vh-60px)] md:min-h-screen pb-16 md:pb-0 overflow-x-hidden">
        {currentTab === 'chat' && (phase === 'complete' ? <Results /> : <ChatWindow />)}
        {currentTab === 'info' && <UserInfoPage />}
        {currentTab === 'streams' && <StreamSummariesPage />}
        {currentTab === 'profile' && <UserProfilePage />}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-paper-dim border-t border-line flex justify-around items-center z-50 shadow-[0_-4px_16px_rgba(20,17,15,0.05)] backdrop-blur-md bg-paper-dim/95">
        <MobileTabButton
          active={currentTab === 'chat'}
          onClick={() => setTab('chat')}
          icon="💬"
          label="Chat"
        />
        <MobileTabButton
          active={currentTab === 'info'}
          onClick={() => setTab('info')}
          icon="👤"
          label="Info"
        />
        <MobileTabButton
          active={currentTab === 'streams'}
          onClick={() => setTab('streams')}
          icon="📚"
          label="Streams"
        />
        <MobileTabButton
          active={currentTab === 'profile'}
          onClick={() => setTab('profile')}
          icon="🗂️"
          label="Profiles"
        />
      </nav>
    </div>
  );
}

function NavLink({ active, onClick, icon, label }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3.5 px-4.5 py-3.5 rounded-2xl text-[14px] font-medium transition-all duration-300 cursor-pointer ${
        active
          ? 'bg-ink text-paper shadow-sm scale-102 font-semibold'
          : 'text-ink/70 hover:bg-paper-dim/60 hover:text-ink'
      }`}
    >
      <span className="text-base select-none">{icon}</span>
      <span>{label}</span>
    </button>
  );
}

function MobileTabButton({ active, onClick, icon, label }) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center justify-center gap-1 w-16 h-full transition-colors cursor-pointer ${
        active ? 'text-clay font-semibold' : 'text-ink/60'
      }`}
    >
      <span className="text-lg">{icon}</span>
      <span className="text-[10px] tracking-wide font-medium">{label}</span>
    </button>
  );
}
