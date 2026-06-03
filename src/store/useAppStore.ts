import { create } from 'zustand';
import { Question, Status, Difficulty, Solution, Sheet, SystemDesignNote } from '../types';
import { auth } from '../firebase';

interface AppState {
  questions: Question[];
  sheets: Sheet[];
  solutions: Record<string, Solution>; // questionId -> Latest Solution
  systemDesignNotes: SystemDesignNote[];
  currentQuestionId: string | null;
  currentSheetId: string | null; // null = Main Question Bank
  selectedLanguage: string;
  isLoading: boolean;
  hasSeeded: boolean;
  userId: string | null;
  
  // Actions
  setQuestions: (questions: Question[]) => void;
  setSystemDesignNotes: (notes: SystemDesignNote[]) => void;
  addSystemDesignNote: (note: Omit<SystemDesignNote, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateSystemDesignNote: (id: string, data: Partial<SystemDesignNote>) => void;
  deleteSystemDesignNote: (id: string) => void;
  addQuestion: (question: Omit<Question, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateQuestion: (id: string, data: Partial<Question>) => void;
  deleteQuestion: (id: string) => void;
  addSheet: (name: string) => void;
  renameSheet: (id: string, name: string) => void;
  deleteSheet: (id: string) => void;
  setCurrentQuestion: (id: string | null) => void;
  setCurrentSheet: (id: string | null) => void;
  updateQuestionStatus: (id: string, status: Status) => void;
  updateTestCases: (id: string, testCases: { input: string; expected: string }[]) => void;
  saveSolution: (questionId: string, solution: Partial<Solution>) => void;
  setSelectedLanguage: (lang: string) => void;
  getProgress: () => { solved: number; total: number; byTopic: Record<string, number> };
  setHasSeeded: () => void;
  setSheets: (sheets: Sheet[]) => void;
  setSolutions: (solutions: Record<string, Solution>) => void;
  fetchAllData: (userId: string) => Promise<void>;
}

const API_BASE = '/api/data';

export const useAppStore = create<AppState>()(
  (set, get) => ({
    questions: [],
    sheets: [],
    solutions: {},
    systemDesignNotes: [],
    currentQuestionId: null,
    currentSheetId: null,
    selectedLanguage: 'javascript',
    isLoading: false,
    hasSeeded: false,
    userId: null,

      setHasSeeded: () => set({ hasSeeded: true }),

      setQuestions: (questions) => set({ questions }),
      setSheets: (sheets) => set({ sheets }),
      setSolutions: (solutions) => set({ solutions }),
      setSystemDesignNotes: (systemDesignNotes) => set({ systemDesignNotes }),

      fetchAllData: async (userId: string) => {
        try {
          const [questionsRes, sheetsRes, solutionsRes, notesRes] = await Promise.all([
            fetch(`${API_BASE}/questions/${userId}`),
            fetch(`${API_BASE}/sheets/${userId}`),
            fetch(`${API_BASE}/solutions/${userId}`),
            fetch(`${API_BASE}/system-design-notes/${userId}`),
          ]);

          const questions = await questionsRes.json();
          const sheets = await sheetsRes.json();
          const solutionsList = await solutionsRes.json();
          const notes = await notesRes.json();

          // Convert solutions list to map keyed by questionId
          const solutions: Record<string, Solution> = {};
          for (const sol of solutionsList) {
            solutions[sol.questionId] = sol;
          }

          set({ questions, sheets, solutions, systemDesignNotes: notes, userId });
        } catch (err) {
          console.error('Failed to fetch data from backend:', err);
        }
      },
      
      addSystemDesignNote: async (data) => {
        const { userId } = get();
        if (!userId) return;
        
        try {
          const res = await fetch(`${API_BASE}/system-design-notes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...data, userId }),
          });
          const newNote = await res.json();
          set((state) => ({ systemDesignNotes: [...state.systemDesignNotes, newNote] }));
        } catch (error) {
          console.error('Failed to add system design note:', error);
        }
      },

      updateSystemDesignNote: async (id, data) => {
        const { userId } = get();
        if (!userId) return;
        
        try {
          const res = await fetch(`${API_BASE}/system-design-notes/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
          });
          const updated = await res.json();
          set((state) => ({
            systemDesignNotes: state.systemDesignNotes.map(n => n.id === id ? updated : n)
          }));
        } catch (error) {
          console.error('Failed to update system design note:', error);
        }
      },

      deleteSystemDesignNote: async (id) => {
        const { userId } = get();
        if (!userId) return;
        
        try {
          await fetch(`${API_BASE}/system-design-notes/${id}`, { method: 'DELETE' });
          set((state) => ({
            systemDesignNotes: state.systemDesignNotes.filter(n => n.id !== id)
          }));
        } catch (error) {
          console.error('Failed to delete system design note:', error);
        }
      },

      addQuestion: async (qData) => {
        const { userId } = get();
        if (!userId) return;
        
        try {
          const res = await fetch(`${API_BASE}/questions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...qData, userId }),
          });
          const newQuestion = await res.json();
          set((state) => ({ questions: [...state.questions, newQuestion] }));
        } catch (error) {
          console.error('Failed to add question:', error);
        }
      },

      updateQuestion: async (id, data) => {
        const { userId } = get();
        if (!userId) return;
        
        try {
          const res = await fetch(`${API_BASE}/questions/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
          });
          const updated = await res.json();
          set((state) => ({
            questions: state.questions.map(q => q.id === id ? updated : q)
          }));
        } catch (error) {
          console.error('Failed to update question:', error);
        }
      },

      deleteQuestion: async (id) => {
        const { userId } = get();
        if (!userId) return;
        
        try {
          await fetch(`${API_BASE}/questions/${id}`, { method: 'DELETE' });
          set((state) => ({
            questions: state.questions.filter(q => q.id !== id),
            currentQuestionId: state.currentQuestionId === id ? null : state.currentQuestionId
          }));
        } catch (error) {
          console.error('Failed to delete question:', error);
        }
      },

      addSheet: async (name) => {
        const { userId } = get();
        if (!userId) return;
        
        try {
          const res = await fetch(`${API_BASE}/sheets`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, userId }),
          });
          const newSheet = await res.json();
          set((state) => ({ sheets: [...state.sheets, newSheet] }));
        } catch (error) {
          console.error('Failed to add sheet:', error);
        }
      },

      renameSheet: async (id, name) => {
        const { userId } = get();
        if (!userId) return;
        
        try {
          const res = await fetch(`${API_BASE}/sheets/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name }),
          });
          const updated = await res.json();
          set((state) => ({
            sheets: state.sheets.map(s => s.id === id ? updated : s)
          }));
        } catch (error) {
          console.error('Failed to rename sheet:', error);
        }
      },

      deleteSheet: async (id) => {
        const { userId } = get();
        if (!userId) return;
        
        try {
          await fetch(`${API_BASE}/sheets/${id}`, { method: 'DELETE' });
          set((state) => ({
            sheets: state.sheets.filter(s => s.id !== id),
            currentSheetId: state.currentSheetId === id ? null : state.currentSheetId
          }));
        } catch (error) {
          console.error('Failed to delete sheet:', error);
        }
      },
      
      setCurrentQuestion: (id) => set({ currentQuestionId: id }),
      setCurrentSheet: (id) => set({ currentSheetId: id, currentQuestionId: null }),
      
      updateQuestionStatus: async (id, status) => {
        const { userId } = get();
        if (!userId) return;
        
        try {
          const res = await fetch(`${API_BASE}/questions/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status }),
          });
          const updated = await res.json();
          set((state) => ({
            questions: state.questions.map(q => q.id === id ? updated : q)
          }));
        } catch (error) {
          console.error('Failed to update question status:', error);
        }
      },
      
      updateTestCases: async (id, testCases) => {
        const { userId } = get();
        if (!userId) return;
        
        try {
          const res = await fetch(`${API_BASE}/questions/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ testCases }),
          });
          const updated = await res.json();
          set((state) => ({
            questions: state.questions.map(q => q.id === id ? updated : q)
          }));
        } catch (error) {
          console.error('Failed to update test cases:', error);
        }
      },

      saveSolution: async (questionId, solutionData) => {
        const { userId } = get();
        if (!userId) return;

        try {
          const state = get();
          const existing = state.solutions[questionId];
          const payload = {
            id: existing?.id,
            questionId,
            userId,
            code: solutionData.code || existing?.code || '',
            language: solutionData.language || existing?.language || state.selectedLanguage,
            notes: solutionData.notes || existing?.notes || '',
            timeComplexity: solutionData.timeComplexity || existing?.timeComplexity || '',
            spaceComplexity: solutionData.spaceComplexity || existing?.spaceComplexity || '',
            drawing: solutionData.drawing !== undefined ? solutionData.drawing : (existing?.drawing || ''),
            ...solutionData
          };
          
          const res = await fetch(`${API_BASE}/solutions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          const saved = await res.json();
          set((state) => ({
            solutions: { ...state.solutions, [questionId]: saved }
          }));
        } catch (error) {
          console.error('Failed to save solution:', error);
        }
      },

      setSelectedLanguage: (selectedLanguage) => set({ selectedLanguage }),

      getProgress: () => {
        const { questions } = get();
        const solved = questions.filter(q => q.status === 'SOLVED').length;
        
        // Simplified topic breakdown calculation
        const byTopic: Record<string, number> = {};
        questions.forEach(q => {
          if (q.status === 'SOLVED') {
            q.topicIds.forEach(topicId => {
              byTopic[topicId] = (byTopic[topicId] || 0) + 1;
            });
          }
        });

        return {
          solved,
          total: questions.length,
          byTopic
        };
      }
    }
  )
);
