import React, { useState } from 'react';
import { X, Globe, Sparkles, Loader2 } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { Difficulty, Status } from '../types';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface AddQuestionModalProps {
  onClose: () => void;
  questionId?: string;
}

export const AddQuestionModal: React.FC<AddQuestionModalProps> = ({ onClose, questionId }) => {
  const addQuestion = useAppStore(state => state.addQuestion);
  const updateQuestion = useAppStore(state => state.updateQuestion);
  const questions = useAppStore(state => state.questions);
  const currentSheetId = useAppStore(state => state.currentSheetId);

  const existingQuestion = questionId ? questions.find(q => q.id === questionId) : null;

  const [url, setUrl] = useState(existingQuestion?.url || '');
  const [title, setTitle] = useState(existingQuestion?.title || '');
  const [description, setDescription] = useState(existingQuestion?.description || '');
  const [difficulty, setDifficulty] = useState<Difficulty>(existingQuestion?.difficulty || 'MEDIUM');
  const [topics, setTopics] = useState(existingQuestion?.topicIds.join(', ') || '');
  const [companies, setCompanies] = useState(existingQuestion?.companies.join(', ') || '');
  const [testCases, setTestCases] = useState<{ input: string; expected: string }[]>(existingQuestion?.testCases || []);
  const [isFetching, setIsFetching] = useState(false);

  const handleFetchInfo = async () => {
    if (!url) {
      alert('Please enter a URL first.');
      return;
    }

    setIsFetching(true);
    try {
      const response = await fetch('/api/ai/parse-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      
      const data = await response.json();
      if (data.response) {
        try {
          const parsed = JSON.parse(data.response.trim());
          if (parsed.title) setTitle(parsed.title);
          if (parsed.description) setDescription(parsed.description);
          if (parsed.difficulty) setDifficulty(parsed.difficulty.toUpperCase());
          if (parsed.topics) setTopics(parsed.topics);
          if (parsed.companies) setCompanies(parsed.companies);
          if (parsed.testCases && Array.isArray(parsed.testCases)) {
            setTestCases(parsed.testCases);
          }
        } catch (parseError) {
          console.error("Failed to parse JSON from AI:", data.response);
          alert("AI returned malformed data. Please try again.");
        }
      } else {
        alert("Failed to fetch information. Error: " + (data.error || "Unknown error"));
      }
    } catch (e) {
      console.error(e);
      alert("Network error while trying to fetch question info.");
    } finally {
      setIsFetching(false);
    }
  };

  const handleAddTestCase = () => {
    setTestCases([...testCases, { input: '', expected: '' }]);
  };

  const handleRemoveTestCase = (index: number) => {
    setTestCases(testCases.filter((_, i) => i !== index));
  };

  const handleTestCaseChange = (index: number, field: 'input' | 'expected', value: string) => {
    const updated = [...testCases];
    updated[index][field] = value;
    setTestCases(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;

    const data = {
      title,
      description,
      url,
      difficulty,
      topicIds: topics.split(',').map(t => t.trim().toLowerCase()).filter(t => t !== ''),
      companies: companies.split(',').map(c => c.trim()).filter(c => c !== ''),
      testCases: testCases.filter(tc => tc.input && tc.expected),
    };

    if (existingQuestion) {
      updateQuestion(existingQuestion.id, data);
    } else {
      addQuestion({
        ...data,
        status: 'PENDING',
        sheetId: currentSheetId || undefined,
      });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between px-8 py-6 border-b">
          <h2 className="text-xl font-bold text-gray-900">{existingQuestion ? 'Edit Question' : 'Add New Question'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6 overflow-y-auto max-h-[80vh]">
          {/* URL Input */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest px-1">Import from URL</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://leetcode.com/problems/..."
                  className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
                />
              </div>
              <button
                type="button"
                onClick={handleFetchInfo}
                disabled={!url || isFetching}
                className="flex items-center gap-2 px-6 bg-blue-50 text-blue-600 rounded-2xl font-bold text-sm hover:bg-blue-100 disabled:opacity-50 transition-all"
              >
                {isFetching ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
                Fetch Info
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="col-span-2 space-y-2">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-widest px-1">Question Title</label>
              <input
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Reverse Linked List"
                className="w-full px-5 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-widest px-1">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                className="w-full px-5 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all appearance-none"
              >
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-widest px-1">Topics (comma separated)</label>
              <input
                type="text"
                value={topics}
                onChange={(e) => setTopics(e.target.value)}
                placeholder="e.g. Arrays, DP, Graphs"
                className="w-full px-5 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-widest px-1">Companies (comma separated)</label>
              <input
                type="text"
                value={companies}
                onChange={(e) => setCompanies(e.target.value)}
                placeholder="e.g. Google, Meta, Amazon"
                className="w-full px-5 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Test Cases (Optional)</label>
              <button
                type="button"
                onClick={handleAddTestCase}
                className="text-xs font-bold text-blue-600 hover:text-blue-700 underline"
              >
                + Add Case
              </button>
            </div>

            <div className="space-y-3">
              {testCases.map((tc, idx) => (
                <div key={idx} className="flex gap-3 items-start animate-in slide-in-from-left-2 duration-200">
                  <div className="flex-1 space-y-1">
                    <input
                      placeholder="Input (e.g. [1,2], 3)"
                      value={tc.input}
                      onChange={(e) => handleTestCaseChange(idx, 'input', e.target.value)}
                      className="w-full px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                    <input
                      placeholder="Expected Output (e.g. [0,1])"
                      value={tc.expected}
                      onChange={(e) => handleTestCaseChange(idx, 'expected', e.target.value)}
                      className="w-full px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveTestCase(idx)}
                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
              {testCases.length === 0 && (
                <p className="text-center py-4 bg-gray-50 border border-dashed rounded-2xl text-[10px] text-gray-400 font-medium">
                  No custom test cases added. Code will run normally.
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest px-1">Description / Notes</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Paste the problem description or add your own summary..."
              className="w-full h-40 px-5 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all resize-none"
            />
          </div>

          <div className="flex gap-4 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-4 bg-gray-100 text-gray-900 rounded-2xl font-bold hover:bg-gray-200 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-4 bg-gray-900 text-white rounded-2xl font-bold hover:bg-black transition-all shadow-lg shadow-gray-200"
            >
              Add Question
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
