import { create } from 'zustand';
import { startSession, sendMessage, whatIf, deleteSession } from '../api/pathfinder';

const useStore = create((set, get) => ({
  // Session
  sessionId: null,
  isLoading: false,
  error: null,
  phase: 'landing', // landing | chat | complete

  // Chat
  messages: [],
  branchScores: {},
  overallConfidence: 0,
  currentCategory: '',
  report: null,

  // What-If
  whatIfRank: null,
  whatIfResult: null,
  whatIfLoading: false,

  // Compare
  compareColleges: [],

  startNewSession: async () => {
    set({ isLoading: true, error: null });
    try {
      const data = await startSession();
      set({
        sessionId: data.session_id,
        phase: 'chat',
        messages: [
          { role: 'assistant', content: data.message, id: Date.now() },
          { role: 'assistant', content: data.first_question, id: Date.now() + 1 },
        ],
        isLoading: false,
        branchScores: {},
        overallConfidence: 0,
        report: null,
        whatIfResult: null,
        compareColleges: [],
      });
    } catch (e) {
      set({ isLoading: false, error: e.message });
    }
  },

  sendUserMessage: async (text) => {
    const { sessionId, messages } = get();
    if (!sessionId || !text.trim()) return;

    const userMsg = { role: 'user', content: text, id: Date.now() };
    set({ messages: [...messages, userMsg], isLoading: true, error: null });

    try {
      const data = await sendMessage(sessionId, text);
      const newMsg = { role: 'assistant', content: data.assistant_message, id: Date.now() + 1 };
      set((s) => ({
        messages: [...s.messages, newMsg],
        branchScores: data.branch_scores,
        overallConfidence: data.overall_confidence,
        currentCategory: data.current_category,
        isLoading: false,
        phase: data.is_complete ? 'complete' : 'chat',
        report: data.report || s.report,
      }));
    } catch (e) {
      set({ isLoading: false, error: e.message });
    }
  },

  runWhatIf: async (rank) => {
    const { sessionId } = get();
    if (!sessionId) return;
    set({ whatIfLoading: true, whatIfRank: rank });
    try {
      const data = await whatIf(sessionId, rank);
      set({ whatIfResult: data, whatIfLoading: false });
    } catch (e) {
      set({ whatIfLoading: false, error: e.message });
    }
  },

  toggleCompare: (college) => {
    const { compareColleges } = get();
    const exists = compareColleges.find((c) => c.name === college.name);
    if (exists) {
      set({ compareColleges: compareColleges.filter((c) => c.name !== college.name) });
    } else if (compareColleges.length < 2) {
      set({ compareColleges: [...compareColleges, college] });
    }
  },

  clearCompare: () => set({ compareColleges: [] }),

  restart: async () => {
    const { sessionId } = get();
    if (sessionId) {
      deleteSession(sessionId).catch(() => {});
    }
    set({
      sessionId: null,
      phase: 'landing',
      messages: [],
      branchScores: {},
      overallConfidence: 0,
      report: null,
      whatIfResult: null,
      whatIfRank: null,
      compareColleges: [],
      error: null,
    });
  },

  clearError: () => set({ error: null }),
}));

export default useStore;
