/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import React from 'react';
import { useAppStore } from './store/useAppStore';
import { Workspace } from './features/workspace/Workspace';
import { AddQuestionModal } from './components/AddQuestionModal';
import { 
  LayoutDashboard, 
  ListTodo, 
  Search, 
  Plus, 
  ExternalLink,
  Target,
  Trophy,
  Flame,
  Brain,
  Clock,
  AlertCircle,
  Trash2,
  Pencil,
  Github,
  LogOut,
  User as UserIcon,
  Loader2
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { auth } from './firebase';
import { signInWithPopup, GoogleAuthProvider, GithubAuthProvider, signOut, onAuthStateChanged, User } from 'firebase/auth';

import { ContributionCalendar } from './components/ContributionCalendar';
import { SystemDesignBoard } from './features/system-design/SystemDesignBoard';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      try {
        const devResponse = await fetch('/api/auth/dev-profile');
        const devData = await devResponse.json();
        
        if (devData.enabled && devData.user) {
          setUser(devData.user as User);
          setAuthLoading(false);
          return;
        }
      } catch (e) {
        console.warn('Dev profile check failed, falling back to Firebase Auth');
      }

      const unsub = onAuthStateChanged(auth, (u) => {
        setUser(u);
        setAuthLoading(false);
      });
      return unsub;
    };

    const cleanupPromise = initAuth();
    return () => {
      cleanupPromise.then(unsub => unsub?.());
    };
  }, []);

  if (authLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#FDFDFD]">
        <Loader2 className="animate-spin text-blue-600" size={32} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#FDFDFD]">
        <div className="bg-white p-10 rounded-3xl shadow-xl max-w-md w-full text-center border border-gray-100">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white mx-auto shadow-lg shadow-blue-200 mb-6">
            <Brain size={32} />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2 tracking-tight">PrepTracker</h1>
          <p className="text-gray-500 mb-10">Sign in to sync your interview prep.</p>
          
          <div className="space-y-4">
            <button 
              onClick={() => signInWithPopup(auth, new GoogleAuthProvider())}
              className="w-full py-3 px-4 bg-white border border-gray-200 rounded-xl flex items-center justify-center gap-3 text-sm flex-1 font-bold text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
              Continue with Google
            </button>
            
            <button 
              onClick={() => signInWithPopup(auth, new GithubAuthProvider())}
              className="w-full py-3 px-4 bg-[#24292F] text-white rounded-xl flex items-center justify-center gap-3 text-sm flex-1 font-bold hover:bg-[#1f2328] transition-all shadow-sm"
            >
              <Github size={20} />
              Continue with GitHub
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <MainApp user={user} />;
}

function MainApp({ user }: { user: User }) {
  const { 
    questions, 
    setQuestions, 
    currentQuestionId, 
    setCurrentQuestion,
    updateQuestion,
    deleteQuestion,
    sheets,
    addSheet,
    renameSheet,
    deleteSheet,
    currentSheetId,
    setCurrentSheet,
    hasSeeded,
    setHasSeeded,
    setSheets,
    setSolutions
  } = useAppStore();
  const [view, setView] = useState<'dashboard' | 'questions' | 'system-design'>('dashboard');
  const [search, setSearch] = useState('');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [selectedCompany, setSelectedCompany] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | undefined>();
  const [newSheetName, setNewSheetName] = useState('');
  const [showSheetInput, setShowSheetInput] = useState(false);
  const [editingSheetId, setEditingSheetId] = useState<string | null>(null);
  const [sheetNameEdit, setSheetNameEdit] = useState('');
  const [dataLoaded, setDataLoaded] = useState(false);

  const { fetchAllData } = useAppStore();

  useEffect(() => {
    const loadData = async () => {
      await fetchAllData(user.uid);
      setDataLoaded(true);
    };
    loadData();
  }, [user.uid, fetchAllData]);

  if (!dataLoaded) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#FDFDFD]">
        <Loader2 className="animate-spin text-blue-600" size={32} />
      </div>
    );
  }

  // Seed checking is only required if questions exist, but skip seeding for simplicity or keep if data is empty.
  if (!hasSeeded && questions.length === 0 && dataLoaded) {
     // Intentionally blank
  }

  if (currentQuestionId) {
    return <Workspace />;
  }

  const filteredQuestions = questions.filter(q => {
    const matchesSearch = q.title.toLowerCase().includes(search.toLowerCase());
    const matchesTopic = selectedTopic === 'all' || q.topicIds.includes(selectedTopic);
    const matchesCompany = selectedCompany === 'all' || q.companies.includes(selectedCompany);
    const matchesSheet = !currentSheetId || q.sheetId === currentSheetId;
    return matchesSearch && matchesTopic && matchesCompany && matchesSheet;
  });

  const allTopics = Array.from(new Set(questions.flatMap(q => q.topicIds))).sort();
  const allCompanies = Array.from(new Set(questions.flatMap(q => q.companies))).sort();

  const groupedQuestions = filteredQuestions.reduce((acc, q) => {
    if (q.topicIds.length === 0) {
      const key = 'Uncategorized';
      if (!acc[key]) acc[key] = [];
      acc[key].push(q);
    } else {
      q.topicIds.forEach(topicId => {
        const key = topicId.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
        if (!acc[key]) acc[key] = [];
        acc[key].push(q);
      });
    }
    return acc;
  }, {} as Record<string, typeof questions>);

  const getStats = () => {
    const total = questions.length;
    const solved = questions.filter(q => q.status === 'SOLVED').length;
    const review = questions.filter(q => q.status === 'NEEDS_REVIEW').length;
    const attempted = questions.filter(q => q.status === 'ATTEMPTED').length;
    const unsolved = questions.filter(q => q.status === 'PENDING').length;
    return { total, solved, review, attempted, unsolved, percent: total > 0 ? Math.round((solved / total) * 100) : 0 };
  };

  const calculateStreak = () => {
    const activeDates = [...new Set(questions
      .filter(q => q.status === 'SOLVED' || q.status === 'ATTEMPTED')
      .map(q => new Date(q.updatedAt).toISOString().split('T')[0]))]
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

    if (activeDates.length === 0) return 0;
    
    let streak = 0;
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

    if (activeDates[0] !== today && activeDates[0] !== yesterday) return 0;

    let currentDate = new Date(activeDates[0]);
    for (let i = 0; i < activeDates.length; i++) {
      if (activeDates[i] === currentDate.toISOString().split('T')[0]) {
        streak++;
        currentDate.setDate(currentDate.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  };

  const recentChallenges = [...questions]
    .filter(q => q.status !== 'PENDING')
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 3);

  const activityMap = questions
    .filter(q => q.status === 'SOLVED' || q.status === 'ATTEMPTED')
    .reduce((acc, q) => {
      const dateStr = new Date(q.updatedAt).toISOString().split('T')[0];
      acc[dateStr] = (acc[dateStr] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

  const stats = getStats();

  const handleAddSheet = (e: React.FormEvent) => {
    e.preventDefault();
    if (newSheetName.trim()) {
      addSheet(newSheetName.trim());
      setNewSheetName('');
      setShowSheetInput(false);
    }
  };

  const handleRenameSheet = (e: React.FormEvent, id: string) => {
    e.preventDefault();
    if (sheetNameEdit.trim()) {
      renameSheet(id, sheetNameEdit.trim());
      setEditingSheetId(null);
    }
  };

  const handleExportToGitHub = () => {
    const bankName = currentSheetId ? sheets.find(s => s.id === currentSheetId)?.name : 'Question Bank';
    const { solutions } = useAppStore.getState();

    const content = filteredQuestions.map(q => {
      const sol = solutions[q.id];
      return `## ${q.title}\n\n**Difficulty:** ${q.difficulty}\n**Status:** ${q.status}\n**URL:** ${q.url || 'N/A'}\n**Topics:** ${q.topicIds.join(', ')}\n**Companies:** ${q.companies.join(', ')}\n\n### Description\n${q.description.replace(/<[^>]*>/g, '')}\n\n${sol ? `### Solution (${sol.language})\n\n\`\`\`${sol.language}\n${sol.code}\n\`\`\`\n\n**Complexity:** ${sol.timeComplexity || 'N/A'} Time, ${sol.spaceComplexity || 'N/A'} Space\n\n**Notes:**\n${sol.notes || 'None'}` : '*No solution saved*'}\n\n---`;
    }).join('\n\n');
    
    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${bankName.replace(/\s+/g, '_')}_export.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-screen bg-[#FDFDFD] font-sans selection:bg-blue-100 selection:text-blue-900">
      {isModalOpen && (
        <AddQuestionModal 
          onClose={() => {
            setIsModalOpen(false);
            setEditingQuestionId(undefined);
          }} 
          questionId={editingQuestionId}
        />
      )}
      
      {/* Sidebar */}
      <aside className="w-64 border-r bg-white flex flex-col pt-8 overflow-y-auto">
        <div className="px-6 mb-8 flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-200 shrink-0">
            <Brain size={24} />
          </div>
          <div className="truncate">
            <h1 className="font-bold text-gray-900 tracking-tight">PrepTracker</h1>
            <p className="text-[10px] uppercase tracking-widest font-bold text-gray-400">v1.0 Professional</p>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-8">
          <div>
            <p className="px-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Main</p>
            <div className="space-y-1">
              <button 
                onClick={() => setView('dashboard')}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-medium text-sm",
                  view === 'dashboard' ? "bg-blue-50 text-blue-700" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                )}
              >
                <LayoutDashboard size={18} /> Dashboard
              </button>
              <button 
                onClick={() => {
                  setView('questions');
                  setCurrentSheet(null);
                }}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-medium text-sm text-left leading-none",
                  (view === 'questions' && !currentSheetId) ? "bg-blue-50 text-blue-700" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                )}
              >
                <ListTodo size={18} /> Question Bank
              </button>
              <button 
                onClick={() => {
                  setView('system-design');
                  setCurrentSheet(null);
                }}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-medium text-sm text-left leading-none",
                  (view === 'system-design') ? "bg-blue-50 text-blue-700" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                )}
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg> System Design
              </button>
            </div>
          </div>

          <div>
            <div className="px-4 flex items-center justify-between mb-2">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Custom Banks</p>
              <button 
                onClick={() => setShowSheetInput(!showSheetInput)}
                className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-gray-900 transition-all"
              >
                <Plus size={14} />
              </button>
            </div>
            
            {showSheetInput && (
              <form onSubmit={handleAddSheet} className="px-4 mb-2">
                <input 
                  autoFocus
                  type="text" 
                  value={newSheetName}
                  onChange={(e) => setNewSheetName(e.target.value)}
                  placeholder="Bank name..."
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-100 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 outline-none"
                />
              </form>
            )}

            <div className="space-y-1">
              {sheets.map(sheet => (
                <div key={sheet.id} className="px-4">
                  <div className={cn(
                    "group/item relative flex items-center rounded-xl transition-all duration-200",
                    (view === 'questions' && currentSheetId === sheet.id) ? "bg-blue-50 text-blue-700" : "text-gray-500 hover:bg-gray-50"
                  )}>
                    {editingSheetId === sheet.id ? (
                      <form onSubmit={(e) => handleRenameSheet(e, sheet.id)} className="w-full py-2">
                        <input 
                          autoFocus
                          type="text" 
                          value={sheetNameEdit}
                          onChange={(e) => setSheetNameEdit(e.target.value)}
                          onBlur={() => setEditingSheetId(null)}
                          className="w-full px-2 py-1 bg-gray-50 border rounded text-xs outline-none"
                        />
                      </form>
                    ) : (
                      <>
                        <button 
                          onClick={() => {
                            setView('questions');
                            setCurrentSheet(sheet.id);
                          }}
                          className="flex-1 flex items-center gap-3 py-3 pl-4 pr-1 font-medium text-sm text-left leading-none truncate overflow-hidden"
                        >
                          <div className={cn(
                            "w-1.5 h-1.5 rounded-full flex-shrink-0",
                            (view === 'questions' && currentSheetId === sheet.id) ? "bg-blue-600" : "bg-blue-300"
                          )} />
                          <span className="truncate">{sheet.name}</span>
                        </button>
                        
                        <div className="flex items-center gap-1 opacity-0 group-hover/item:opacity-100 transition-all pr-2 shrink-0">
                          <button 
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setEditingSheetId(sheet.id);
                              setSheetNameEdit(sheet.name);
                            }}
                            className="p-1 hover:bg-white rounded-md text-gray-400 hover:text-blue-600 shadow-sm border border-gray-100 active:scale-95"
                          >
                            <Pencil size={12} />
                          </button>
                          <button 
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              deleteSheet(sheet.id);
                            }}
                            className="p-1 hover:bg-white rounded-md text-gray-400 hover:text-red-500 shadow-sm border border-gray-100 active:scale-95"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ))}
              {sheets.length === 0 && !showSheetInput && (
                <p className="px-4 py-3 text-[10px] text-gray-300 font-medium italic">No custom banks yet</p>
              )}
            </div>
          </div>
        </nav>

        <div className="p-6 border-t space-y-4">
          <div className="bg-gray-900 rounded-2xl p-4 text-white">
            <div className="flex justify-between items-center mb-4">
              <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Current Streak</span>
              <Flame size={14} className="text-orange-500" />
            </div>
            <p className="text-2xl font-bold">{calculateStreak()} Days</p>
            <div className="mt-4 h-1.5 w-full bg-gray-800 rounded-full overflow-hidden">
              <div className="h-full bg-blue-500" style={{ width: `${Math.min(calculateStreak() * 10, 100)}%` }} />
            </div>
          </div>
          
          <button 
            onClick={() => auth.signOut()}
            className="w-full py-3 px-4 bg-gray-50 text-gray-600 rounded-xl flex items-center justify-center gap-2 text-sm font-bold hover:bg-red-50 hover:text-red-600 transition-all border border-gray-100"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        {view === 'system-design' ? (
          <SystemDesignBoard />
        ) : (
          <>
            <header className="px-10 py-8 flex items-center justify-between sticky top-0 bg-white/80 backdrop-blur-md z-10">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-4">
                  {view === 'dashboard' ? 'Overview' : (currentSheetId ? sheets.find(s => s.id === currentSheetId)?.name : 'Question Bank')}
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  {currentSheetId ? 'Private batch space' : `Welcome back! You've solved ${stats.solved} questions this week.`}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input 
                    type="text" 
                    placeholder="Search questions..." 
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-10 pr-4 py-2 bg-gray-100 border-none rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all w-64"
                  />
                </div>

                {view === 'questions' && (
                  <div className="flex gap-2">
                    <select 
                      value={selectedTopic}
                      onChange={(e) => setSelectedTopic(e.target.value)}
                      className="px-4 py-2 bg-gray-100 border-none rounded-xl text-sm focus:ring-2 focus:ring-blue-500 transition-all font-medium appearance-none"
                    >
                      <option value="all">All Topics</option>
                      {allTopics.map(t => (
                        <option key={t} value={t}>{t.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}</option>
                      ))}
                    </select>

                    <select 
                      value={selectedCompany}
                      onChange={(e) => setSelectedCompany(e.target.value)}
                      className="px-4 py-2 bg-gray-100 border-none rounded-xl text-sm focus:ring-2 focus:ring-blue-500 transition-all font-medium appearance-none"
                    >
                      <option value="all">All Companies</option>
                      {allCompanies.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                )}

                {view === 'questions' && (
                  <button 
                    onClick={handleExportToGitHub}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-xl text-sm font-bold hover:bg-gray-200 transition-all border border-gray-200"
                    title="Export Bank to Markdown (GitHub ready)"
                  >
                    <Github size={16} /> Export
                  </button>
                )}

                <button 
                  onClick={() => setIsModalOpen(true)}
                  className="p-2.5 bg-gray-900 text-white rounded-xl hover:bg-black transition-all shadow-lg shadow-gray-200"
                >
                  <Plus size={20} />
                </button>
              </div>
            </header>

            <div className="px-10 pb-12">
              {view === 'dashboard' ? (
                <div className="space-y-8">
              {/* Stats Grid */}
              <div className="grid grid-cols-4 gap-6">
                <StatCard 
                  title="Solved" 
                  value={stats.solved.toString()} 
                  trend="+2 today" 
                  icon={<Trophy className="text-yellow-600" />} 
                  bgColor="bg-yellow-50"
                />
                <StatCard 
                  title="Needs Review" 
                  value={stats.review.toString()} 
                  trend="High priority" 
                  icon={<AlertCircle className="text-red-600" />} 
                  bgColor="bg-red-50"
                />
                <StatCard 
                  title="Attempted" 
                  value={stats.attempted.toString()} 
                  trend={`${stats.unsolved} Pending left`} 
                  icon={<Clock className="text-blue-600" />} 
                  bgColor="bg-blue-50"
                />
                <StatCard 
                  title="Completion" 
                  value={`${stats.percent}%`} 
                  trend="Goal: 100%" 
                  icon={<Target className="text-purple-600" />} 
                  bgColor="bg-purple-50"
                />
              </div>

              <div className="grid grid-cols-3 gap-8">
                <div className="col-span-2 bg-white border border-gray-100 rounded-3xl p-8 shadow-sm">
                  <div className="flex items-center justify-between mb-8">
                    <h3 className="text-lg font-bold">Recent Challenges</h3>
                    <button onClick={() => setView('questions')} className="text-sm font-semibold text-blue-600 hover:underline">View All</button>
                  </div>
                  <div className="space-y-4">
                    {recentChallenges.length > 0 ? recentChallenges.map(q => (
                      <div key={q.id} className="flex items-center justify-between p-4 hover:bg-gray-50 rounded-2xl transition-colors cursor-pointer border border-transparent hover:border-gray-100">
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            "w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs",
                            q.difficulty === 'EASY' ? "bg-green-100 text-green-700" :
                            q.difficulty === 'MEDIUM' ? "bg-yellow-100 text-yellow-700" :
                            "bg-red-100 text-red-700"
                          )}>
                            {q.difficulty[0]}
                          </div>
                          <div>
                            <h4 className="font-bold text-gray-900">{q.title}</h4>
                            <div className="flex gap-2 mt-1">
                              {q.topicIds.map(t => (
                                <span key={t} className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{t}</span>
                              ))}
                            </div>
                          </div>
                        </div>
                        <button 
                          onClick={() => setCurrentQuestion(q.id)}
                          className="px-4 py-2 bg-gray-50 text-gray-900 rounded-xl font-bold text-xs hover:bg-gray-100 transition-all border border-gray-200"
                        >
                          Continue
                        </button>
                      </div>
                    )) : (
                      <div className="text-center py-8 text-gray-400 text-sm">
                        No recent activity. Start solving!
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-gradient-to-br from-blue-600 to-blue-800 rounded-3xl p-8 text-white shadow-xl shadow-blue-200 flex flex-col justify-between">
                  <div>
                    <h3 className="text-xl font-bold mb-2">Ready to Grind?</h3>
                    <p className="text-blue-100 text-sm leading-relaxed">System will pick a random unsolved challenge for your next interview prep.</p>
                  </div>
                  <button 
                    onClick={() => {
                      const unsolved = questions.filter(q => q.status !== 'SOLVED');
                      if (unsolved.length > 0) {
                        const random = unsolved[Math.floor(Math.random() * unsolved.length)];
                        setCurrentQuestion(random.id);
                      } else if (questions.length > 0) {
                        const random = questions[Math.floor(Math.random() * questions.length)];
                        setCurrentQuestion(random.id);
                      } else {
                        alert("Please add some questions first!");
                      }
                    }}
                    className="w-full py-4 bg-white text-blue-700 rounded-2xl font-bold hover:scale-[1.02] transition-transform shadow-lg shadow-blue-900/20"
                  >
                    Start Daily Batch
                  </button>
                </div>
              </div>

              <ContributionCalendar activityMap={activityMap} streak={calculateStreak()} />
            </div>
          ) : (
            <div className="space-y-12">
              {Object.entries(groupedQuestions).map(([topic, topicQuestions]) => (
                <section key={topic}>
                  <div className="flex items-center gap-3 mb-6">
                    <h3 className="text-xl font-bold text-gray-900">{topic}</h3>
                    <span className="px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full text-xs font-bold">
                      {topicQuestions.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {topicQuestions.map(q => (
                      <QuestionCard 
                        key={q.id} 
                        question={q} 
                        onClick={() => setCurrentQuestion(q.id)} 
                        onEdit={() => {
                          setEditingQuestionId(q.id);
                          setIsModalOpen(true);
                        }}
                        onDelete={() => {
                          deleteQuestion(q.id);
                        }}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
        </>
        )}
      </main>
    </div>
  );
}

function StatCard({ title, value, trend, icon, bgColor }: { title: string, value: string, trend: string, icon: React.ReactNode, bgColor: string }) {
  return (
    <div className="bg-white border border-gray-100 p-6 rounded-3xl shadow-sm hover:shadow-md transition-shadow">
      <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center mb-4 shadow-inner", bgColor)}>
        {icon}
      </div>
      <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">{title}</p>
      <h3 className="text-2xl font-bold text-gray-900 mb-2">{value}</h3>
      <p className="text-xs font-medium text-gray-500">{trend}</p>
    </div>
  );
}

function QuestionCard({ question, onClick, onEdit, onDelete }: { key?: string, question: any, onClick: () => void, onEdit: () => void, onDelete: () => void }) {
  const statusColors = {
    SOLVED: 'bg-green-500',
    ATTEMPTED: 'bg-yellow-500',
    NEEDS_REVIEW: 'bg-red-500',
    PENDING: 'bg-gray-300'
  };

  return (
    <div 
      onClick={onClick}
      className="group bg-white border border-gray-100 p-6 rounded-3xl shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer relative"
    >
      <div className="absolute top-4 right-4 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all z-20">
        <button 
          onClick={(e) => {
            e.stopPropagation();
            onEdit();
          }}
          className="p-2 bg-white/90 backdrop-blur shadow-sm border border-gray-100 rounded-lg text-gray-500 hover:text-blue-600 hover:scale-110 transition-all"
        >
          <Pencil size={14} />
        </button>
        <button 
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="p-2 bg-white/90 backdrop-blur shadow-sm border border-gray-100 rounded-lg text-gray-500 hover:text-red-600 hover:scale-110 transition-all"
        >
          <Trash2 size={14} />
        </button>
      </div>

      <div className="flex justify-between items-start mb-4">
        <div className={cn("w-2.5 h-2.5 rounded-full", statusColors[question.status as keyof typeof statusColors])} />
        <a 
          href={question.url} 
          target="_blank" 
          rel="noreferrer" 
          onClick={(e) => e.stopPropagation()}
          className="text-gray-300 hover:text-blue-500 transition-colors pr-8"
        >
          <ExternalLink size={16} />
        </a>
      </div>
      <h3 className="text-lg font-bold text-gray-900 group-hover:text-blue-600 transition-colors mb-2 line-clamp-1">{question.title}</h3>
      <div className="flex flex-wrap gap-2 mb-2">
        {question.topicIds.map((t: string) => (
          <span key={t} className="px-2 py-0.5 bg-gray-50 text-gray-500 rounded text-[10px] font-bold uppercase tracking-wider">{t}</span>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 mb-6">
        {question.companies?.map((c: string) => (
          <span key={c} className="px-2 py-0.5 bg-blue-50 text-blue-500 rounded text-[10px] font-bold uppercase tracking-wider border border-blue-100">{c}</span>
        ))}
      </div>
      <div className="flex items-center justify-between pt-4 border-t border-gray-50">
        <span className={cn(
          "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-widest border",
          question.difficulty === 'EASY' ? "text-green-600 bg-green-50 border-green-100" :
          question.difficulty === 'MEDIUM' ? "text-yellow-600 bg-yellow-50 border-yellow-100" :
          "text-red-600 bg-red-50 border-red-100"
        )}>
          {question.difficulty}
        </span>
        <button className="text-xs font-bold text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity">Solve Now</button>
      </div>
    </div>
  );
}

