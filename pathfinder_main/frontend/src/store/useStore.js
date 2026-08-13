import { create } from 'zustand';
import { startSession, sendMessage, whatIf, deleteSession, updateProfile } from '../api/pathfinder';

const useStore = create((set, get) => ({
  // Session
  sessionId: null,
  isLoading: false,
  error: null,
  phase: 'landing', // landing | chat | complete
  currentTab: 'chat', // chat | info | streams | profile

  // Chat
  messages: [],
  branchScores: {},
  overallConfidence: 0,
  currentCategory: '',
  report: null,

  // Student Info
  studentName: '',
  jeeMainRank: '',
  jeeAdvancedRank: '',
  kcetRank: '',
  studentBudget: '',
  studentLocation: '',
  rejectedBranches: [],

  // History List (Saved Profiles)
  history: [],

  // Actions
  openHistory: () => {
    get().loadHistory();
    set({ phase: 'chat', currentTab: 'profile' });
  },

  loadHistory: () => {
    try {
      const data = localStorage.getItem('pathfinder_history');
      if (data) {
        set({ history: JSON.parse(data) });
      } else {
        set({ history: [] });
      }
    } catch (e) {
      console.error("Failed to load history", e);
    }
  },

  saveSessionToHistory: (recommendedBranch, confidence, messages, report) => {
    const { sessionId, studentName, jeeMainRank, jeeAdvancedRank, kcetRank, studentBudget, studentLocation, history } = get();
    if (!sessionId) return;

    // Check if session already saved
    const existsIdx = history.findIndex((h) => h.sessionId === sessionId);
    
    const profile = {
      id: sessionId,
      sessionId,
      studentName: studentName || 'Student ' + (history.length + 1),
      jeeMainRank: jeeMainRank || report?.jee_main_rank || report?.student_rank || null,
      jeeAdvancedRank: jeeAdvancedRank || report?.jee_advanced_rank || null,
      kcetRank: kcetRank || report?.kcet_rank || null,
      budget: studentBudget || report?.budget_lakh || null,
      location: studentLocation || report?.preferred_location || null,
      recommendedBranch: recommendedBranch || report?.recommended_branch || get().report?.recommended_branch || 'CS',
      confidence: confidence || report?.confidence || get().overallConfidence || 0.85,
      messages: messages || get().messages,
      report: report || get().report,
      date: new Date().toLocaleDateString()
    };

    let updatedHistory;
    if (existsIdx >= 0) {
      updatedHistory = [...history];
      updatedHistory[existsIdx] = profile;
    } else {
      updatedHistory = [...history, profile];
    }

    localStorage.setItem('pathfinder_history', JSON.stringify(updatedHistory));
    set({ history: updatedHistory });
  },

  deleteHistoryItem: (id) => {
    const { history } = get();
    const updatedHistory = history.filter((h) => h.id !== id);
    localStorage.setItem('pathfinder_history', JSON.stringify(updatedHistory));
    set({ history: updatedHistory });
  },

  updateStudentInfo: async (data) => {
    const { sessionId } = get();
    // Update local state
    set({
      studentName: data.studentName ?? get().studentName,
      jeeMainRank: data.jeeMainRank ?? get().jeeMainRank,
      jeeAdvancedRank: data.jeeAdvancedRank ?? get().jeeAdvancedRank,
      kcetRank: data.kcetRank ?? get().kcetRank,
      studentBudget: data.studentBudget ?? get().studentBudget,
      studentLocation: data.studentLocation ?? get().studentLocation,
    });

    if (sessionId) {
      set({ isLoading: true });
      try {
        const res = await updateProfile(sessionId, {
          student_name: data.studentName || null,
          rank: data.jeeMainRank ? parseInt(data.jeeMainRank, 10) : null,
          jee_main_rank: data.jeeMainRank ? parseInt(data.jeeMainRank, 10) : null,
          jee_advanced_rank: data.jeeAdvancedRank ? parseInt(data.jeeAdvancedRank, 10) : null,
          kcet_rank: data.kcetRank ? parseInt(data.kcetRank, 10) : null,
          budget_lakh: data.studentBudget ? parseFloat(data.studentBudget) : null,
          preferred_location: data.studentLocation || null,
        });
        
        // Update store values from backend response
        set({
          studentName: res.profile.student_name || '',
          jeeMainRank: res.profile.jee_main_rank ? res.profile.jee_main_rank.toString() : (res.profile.rank ? res.profile.rank.toString() : ''),
          jeeAdvancedRank: res.profile.jee_advanced_rank ? res.profile.jee_advanced_rank.toString() : '',
          kcetRank: res.profile.kcet_rank ? res.profile.kcet_rank.toString() : '',
          studentBudget: res.profile.budget_lakh ? res.profile.budget_lakh.toString() : '',
          studentLocation: res.profile.preferred_location || '',
          branchScores: res.profile.branch_scores || get().branchScores,
          isLoading: false
        });
      } catch (e) {
        set({ isLoading: false, error: e.message });
      }
    }
  },

  setTab: (tab) => set({ currentTab: tab }),

  // What-If
  whatIfRank: null,
  whatIfResult: null,
  whatIfLoading: false,

  // Compare
  compareColleges: [],

  startNewSession: async () => {
    set({ isLoading: true, error: null });
    get().loadHistory();
    try {
      const data = await startSession();
      set({
        sessionId: data.session_id,
        phase: 'chat',
        currentTab: 'chat',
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
        studentName: '',
        jeeMainRank: '',
        jeeAdvancedRank: '',
        kcetRank: '',
        studentBudget: '',
        studentLocation: '',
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
      
      const updatedMessages = [...get().messages, newMsg];
      
      set((s) => ({
        messages: updatedMessages,
        branchScores: data.branch_scores,
        overallConfidence: data.overall_confidence,
        currentCategory: data.current_category,
        isLoading: false,
        phase: data.is_complete ? 'complete' : 'chat',
        report: data.report || s.report,
      }));

      // Automatically sync name/rank/budget/location if they were parsed from message
      if (data.report) {
        set({
          jeeMainRank: data.report.jee_main_rank ? data.report.jee_main_rank.toString() : (data.report.student_rank ? data.report.student_rank.toString() : get().jeeMainRank),
          jeeAdvancedRank: data.report.jee_advanced_rank ? data.report.jee_advanced_rank.toString() : get().jeeAdvancedRank,
          kcetRank: data.report.kcet_rank ? data.report.kcet_rank.toString() : get().kcetRank,
          studentBudget: data.report.budget_lakh ? data.report.budget_lakh.toString() : get().studentBudget,
          studentLocation: data.report.preferred_location || get().studentLocation,
        });
      }

      // Automatically save to history if complete
      if (data.is_complete) {
        get().saveSessionToHistory(
          data.report?.recommended_branch,
          data.overall_confidence,
          updatedMessages,
          data.report
        );
      }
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
      studentName: '',
      jeeMainRank: '',
      jeeAdvancedRank: '',
      kcetRank: '',
      studentBudget: '',
      studentLocation: '',
    });
  },

  clearError: () => set({ error: null }),
}));

export default useStore;
