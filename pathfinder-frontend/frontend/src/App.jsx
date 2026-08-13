import useStore from './store/useStore';
import Landing from './components/Landing';
import ChatWindow from './components/ChatWindow';
import Results from './components/Results';

export default function App() {
  const phase = useStore((s) => s.phase);

  if (phase === 'landing') return <Landing />;
  if (phase === 'complete') return <Results />;
  return <ChatWindow />;
}
