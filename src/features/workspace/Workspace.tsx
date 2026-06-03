import React, { useEffect, useState, useRef } from 'react';
import Editor from '@monaco-editor/react';
import { jsPDF } from 'jspdf';
import { useAppStore } from '../../store/useAppStore';
import { 
  BookOpen, Save, CheckCircle, Clock, AlertCircle, ChevronLeft, ExternalLink, 
  Download, Play, Terminal, Beaker, Plus, X, Image as ImageIcon, FileText, 
  Paperclip, Palette, Trash2, Bot
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { DrawingCanvas } from '../../components/DrawingCanvas';
import { Panel, Group as PanelGroup, Separator as PanelResizeHandle } from 'react-resizable-panels';
import { DsaAiChatPanel } from './DsaAiChatPanel';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const Workspace: React.FC = () => {
  const { 
    currentQuestionId, 
    questions, 
    solutions, 
    saveSolution, 
    updateQuestionStatus,
    updateTestCases,
    selectedLanguage,
    setSelectedLanguage,
    setCurrentQuestion 
  } = useAppStore();

  const question = questions.find(q => q.id === currentQuestionId);
  const existingSolution = currentQuestionId ? solutions[currentQuestionId] : null;
  
  const [code, setCode] = useState(existingSolution?.code || '// Write your solution here...');
  const [notes, setNotes] = useState(existingSolution?.notes || '');
  const [drawing, setDrawing] = useState(existingSolution?.drawing || '');
  const [attachments, setAttachments] = useState(existingSolution?.attachments || []);
  const [showDrawing, setShowDrawing] = useState(false);
  
  const [output, setOutput] = useState<string>('');
  const [testResults, setTestResults] = useState<{ passed: boolean; input: string; expected: string; actual: string }[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [activeTab, setActiveTab] = useState<'desc' | 'tests' | 'notes'>('desc');
  const [rateLimit, setRateLimit] = useState<{ remaining: number, limit: number } | null>(null);
  const [isAiPanelOpen, setIsAiPanelOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (existingSolution) {
      setCode(existingSolution.code);
      setNotes(existingSolution.notes || '');
      setDrawing(existingSolution.drawing || '');
      setAttachments(existingSolution.attachments || []);
    } else {
      setCode('// Write your solution here...');
      setNotes('');
      setDrawing('');
      setAttachments([]);
    }
    setOutput('');
    setTestResults([]);
  }, [currentQuestionId, existingSolution]);

  const runCode = async () => {
    setIsRunning(true);
    setTestResults([]);

    try {
      const lang = selectedLanguage;
      
      setOutput(`Executing code remotely via Spring Boot proxy...\n`);
      
      let codeToRun = code;
      const testCases = question?.testCases || [];
      if (testCases.length > 0) {
        if (lang === 'javascript' || lang === 'typescript') {
          codeToRun += `\n\n// --- Test Cases Generated ---\n`;
          testCases.forEach((tc, idx) => {
             codeToRun += `\ntry {\n  const res = typeof solution !== 'undefined' ? solution(${tc.input}) : (typeof twoSum !== 'undefined' ? twoSum(${tc.input}) : undefined);\n  console.log("Test Case ${idx + 1}: " + ((JSON.stringify(res) === '${tc.expected}') ? "✅ PASS" : "❌ FAIL (Expected: ${tc.expected}, Got: " + JSON.stringify(res) + ")"));\n} catch(e) { console.log("Test Case ${idx + 1}: ❌ Error: " + e.message); }\n`;
          });
        } else if (lang === 'python') {
          codeToRun += `\n\n# --- Test Cases Generated ---\nimport json\n`;
          testCases.forEach((tc, idx) => {
             codeToRun += `\ntry:\n  res = None\n  if 'solution' in globals(): res = globals()['solution'](${tc.input})\n  elif 'twoSum' in globals(): res = globals()['twoSum'](${tc.input})\n  \n  expected = '${tc.expected}'\n  res_str = json.dumps(res).replace(' ', '')\n  if res_str == expected.replace(' ', ''):\n    print(f"Test Case ${idx + 1}: ✅ PASS")\n  else:\n    print(f"Test Case ${idx + 1}: ❌ FAIL (Expected: {expected}, Got: {res_str})")\nexcept Exception as e:\n  print(f"Test Case ${idx + 1}: ❌ Error: {str(e)}")\n`;
          });
        }
      }

      // Judge0 Language IDs
      const languageMap: Record<string, number> = {
        javascript: 63,
        typescript: 74,
        java: 62,
        python: 71,
        cpp: 54
      };

      const langId = languageMap[lang] || 63;

      // Call the Spring Boot backend proxy
      const response = await fetch(`http://localhost:8080/api/execute`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          sourceCode: codeToRun,
          languageId: langId
        })
      });

      // Update rate limits if passed by our proxy
      const data = await response.json();
      
      if (data.rateLimit_remaining !== undefined && data.rateLimit_limit !== undefined) {
        setRateLimit({ remaining: data.rateLimit_remaining, limit: data.rateLimit_limit });
      }

      if (response.ok && !data.error) {
        let out = data.stdout || '';
        if (data.stderr) out += '\n[STDERR]\n' + data.stderr;
        if (data.compile_output) out += '\n[COMPILE]\n' + data.compile_output;
        
        let displayOut = out || '(No output)';
        if (data.status?.description && data.status.id !== 3) { // 3 is accepted
           displayOut = `[Status: ${data.status.description}]\n${displayOut}`;
        }
        setOutput(`Execution finished.\n\nOutput:\n${displayOut}`);
      } else {
        // Fallback for API errors
        setOutput(`API Error: ${data.message || data.error || 'Failed to execute code'}\n\nStatus: ${response.status}`);
      }
    } catch (err: any) {
      setOutput(`\nFatal Error: ${err.message}`);
    } finally {
      setIsRunning(false);
    }
  };

  if (!question) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500 bg-gray-50">
        <BookOpen size={48} className="mb-4 opacity-20" />
        <p className="text-lg font-medium">Select a question to start coding</p>
      </div>
    );
  }

  const handleSave = () => {
    if (currentQuestionId) {
      saveSolution(currentQuestionId, { code, notes, drawing, attachments });
      alert('Solution saved successfully!');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const newAttachment = {
          id: Math.random().toString(36).substring(7),
          name: file.name,
          type: file.type,
          url: event.target?.result as string,
          size: file.size
        };
        setAttachments(prev => [...prev, newAttachment]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeAttachment = (id: string) => {
    setAttachments(prev => prev.filter(a => a.id !== id));
  };

  const handleExportPDF = () => {
    const doc = new jsPDF();
    const margin = 20;
    let y = 30;

    // Title
    doc.setFontSize(22);
    doc.text(question.title, margin, y);
    y += 10;

    // Meta Info
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Difficulty: ${question.difficulty} | Status: ${question.status}`, margin, y);
    y += 5;
    if (question.url) {
      doc.text(`URL: ${question.url}`, margin, y);
      y += 10;
    }

    // Description
    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.text('Description:', margin, y);
    y += 7;
    doc.setFontSize(10);
    const plainDescription = question.description.replace(/<[^>]*>/g, '');
    const splitDesc = doc.splitTextToSize(plainDescription, 170);
    doc.text(splitDesc, margin, y);
    y += (splitDesc.length * 5) + 10;

    // Solution
    if (y > 250) { doc.addPage(); y = 20; }
    doc.setFontSize(14);
    doc.text('Solution:', margin, y);
    y += 7;
    doc.setFont('courier', 'normal');
    doc.setFontSize(8);
    const splitCode = doc.splitTextToSize(code, 170);
    doc.text(splitCode, margin, y);
    y += (splitCode.length * 4) + 10;

    // Notes
    if (notes) {
      if (y > 250) { doc.addPage(); y = 20; }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text('Notes:', margin, y);
      y += 7;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      const splitNotes = doc.splitTextToSize(notes, 170);
      doc.text(splitNotes, margin, y);
    }

    doc.save(`${question.title.replace(/\s+/g, '_')}_solution.pdf`);
  };

  const handleDownloadSource = () => {
    const extensionMap: Record<string, string> = {
      javascript: 'js',
      typescript: 'ts',
      python: 'py',
      cpp: 'cpp',
      java: 'java',
    };
    
    const ext = extensionMap[selectedLanguage] || 'txt';
    const cleanDesc = question.description.replace(/<[^>]*>/g, '');
    
    let commentBlock = '';
    if (selectedLanguage === 'python') {
      commentBlock = `"""\nQUESTION: ${question.title}\n\n${cleanDesc}\n"""\n\n`;
    } else {
      commentBlock = `/*\nQUESTION: ${question.title}\n\n${cleanDesc}\n*/\n\n`;
    }

    const fullContent = commentBlock + code;
    const blob = new Blob([fullContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${question.title.replace(/\s+/g, '_')}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const difficultyColor = {
    EASY: 'text-green-600 bg-green-50 px-2 py-0.5 rounded-full text-xs font-bold border border-green-100',
    MEDIUM: 'text-yellow-600 bg-yellow-50 px-2 py-0.5 rounded-full text-xs font-bold border border-yellow-100',
    HARD: 'text-red-600 bg-red-50 px-2 py-0.5 rounded-full text-xs font-bold border border-red-100'
  };

  return (
    <div className="flex flex-col h-screen bg-white">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-3 border-b bg-gray-50/50">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setCurrentQuestion(null)}
            className="p-1 hover:bg-gray-200 rounded-lg transition-colors"
          >
            <ChevronLeft size={20} />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-semibold text-gray-900 leading-tight truncate max-w-md">
                {question.title}
              </h1>
              {question.url && (
                <a 
                  href={question.url} 
                  target="_blank" 
                  rel="noreferrer" 
                  className="p-1 text-blue-500 hover:bg-blue-50 rounded-md transition-all"
                  title="Open Source Problem"
                >
                  <ExternalLink size={16} />
                </a>
              )}
            </div>
            <span className={cn(difficultyColor[question.difficulty])}>
              {question.difficulty}
            </span>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            onClick={handleDownloadSource}
            className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-md hover:bg-blue-100 transition-colors text-sm font-medium border border-blue-100"
            title="Download source code"
          >
            <Download size={16} /> Code
          </button>

          <button 
            onClick={handleExportPDF}
            className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors text-sm font-medium border border-gray-200"
          >
            <Download size={16} /> PDF
          </button>

          <button 
            onClick={runCode}
            disabled={isRunning}
            className="flex items-center gap-2 px-4 py-1.5 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors text-sm font-bold shadow-sm disabled:opacity-50"
          >
            {isRunning ? <Clock size={16} className="animate-spin" /> : <Play size={16} />} Run
          </button>

          <select 
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            className="px-3 py-1.5 bg-white border rounded-md text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="javascript">JavaScript</option>
            <option value="typescript">TypeScript</option>
            <option value="java">Java</option>
            <option value="python">Python</option>
            <option value="cpp">C++</option>
          </select>
          
          <button 
            onClick={() => setIsAiPanelOpen(!isAiPanelOpen)}
            className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-md transition-colors text-sm font-medium border",
              isAiPanelOpen ? "bg-purple-100 text-purple-700 border-purple-200" : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
            )}
          >
            <Bot size={16} /> CodeSensei
          </button>

          <button 
            onClick={handleSave}
            className="flex items-center gap-2 px-4 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm font-medium shadow-sm"
          >
            <Save size={16} /> Save
          </button>
        </div>
      </header>

      {/* Main Content (Split Pane) */}
      <div className="flex-1 overflow-hidden">
        <PanelGroup id="main-group" autoSave="ide-layout" orientation="horizontal">
          {/* Sidebar Panel */}
          <Panel defaultSize={30} minSize={20} className="flex flex-col bg-white">
            <div className="flex border-b">
              {[
                { id: 'desc', label: 'Description', icon: <BookOpen size={16} /> },
                { id: 'tests', label: 'Test Cases', icon: <Beaker size={16} /> },
                { id: 'notes', label: 'Personal Notes', icon: <Paperclip size={16} /> },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-2 py-3 text-sm font-bold transition-all border-b-2",
                    activeTab === tab.id 
                      ? "border-blue-600 text-blue-600 bg-blue-50/50" 
                      : "border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50"
                  )}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>

          <div className="flex-1 overflow-y-auto p-6">
            {activeTab === 'desc' && (
              <div className="prose prose-sm max-w-none">
                <div 
                  className="text-gray-700 whitespace-pre-wrap leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: question.description }}
                />
                
                <div className="mt-8 border-t pt-6">
                  <h3 className="text-lg font-bold mb-4">Status</h3>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'SOLVED', icon: <CheckCircle size={14} />, label: 'Solved', color: 'hover:bg-green-100 hover:text-green-700 border-green-200' },
                      { id: 'ATTEMPTED', icon: <Clock size={14} />, label: 'Attempted', color: 'hover:bg-yellow-100 hover:text-yellow-700 border-yellow-200' },
                      { id: 'NEEDS_REVIEW', icon: <AlertCircle size={14} />, label: 'Review Needed', color: 'hover:bg-red-100 hover:text-red-700 border-red-200' },
                    ].map((status) => (
                      <button
                        key={status.id}
                        onClick={() => updateQuestionStatus(question.id, status.id as any)}
                        className={cn(
                          "flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-all",
                          question.status === status.id 
                            ? "bg-gray-900 text-white border-gray-900" 
                            : cn("bg-white text-gray-600", status.color)
                        )}
                      >
                        {status.icon} {status.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'tests' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-gray-900">Custom Test Cases</h3>
                  <button 
                    onClick={() => {
                      const newTests = [...(question.testCases || []), { input: '', expected: '' }];
                      updateTestCases(question.id, newTests);
                    }}
                    className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold hover:bg-blue-100 transition-all"
                  >
                    <Plus size={14} /> Add Test Case
                  </button>
                </div>

                <div className="space-y-4">
                  {(question.testCases || []).map((tc, idx) => (
                    <div key={idx} className="p-4 bg-gray-50 rounded-2xl border border-gray-100 relative group/tc">
                      <button 
                        onClick={() => {
                          const newTests = question.testCases.filter((_, i) => i !== idx);
                          updateTestCases(question.id, newTests);
                        }}
                        className="absolute right-4 top-4 p-1 text-gray-400 hover:text-red-500 opacity-0 group-hover/tc:opacity-100 transition-all"
                      >
                        <X size={16} />
                      </button>
                      <div className="grid grid-cols-1 gap-3">
                        <div>
                          <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1">Input</label>
                          <input 
                            value={tc.input}
                            onChange={(e) => {
                              const newTests = [...question.testCases];
                              newTests[idx].input = e.target.value;
                              updateTestCases(question.id, newTests);
                            }}
                            className="w-full px-3 py-2 bg-white border border-gray-100 rounded-xl text-xs font-mono focus:ring-2 focus:ring-blue-500 outline-none"
                            placeholder="e.g. [1,2], 3"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1">Expected Output</label>
                          <input 
                            value={tc.expected}
                            onChange={(e) => {
                              const newTests = [...question.testCases];
                              newTests[idx].expected = e.target.value;
                              updateTestCases(question.id, newTests);
                            }}
                            className="w-full px-3 py-2 bg-white border border-gray-100 rounded-xl text-xs font-mono focus:ring-2 focus:ring-blue-500 outline-none"
                            placeholder="e.g. [0,1]"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                  {(question.testCases || []).length === 0 && (
                    <div className="text-center py-12 border-2 border-dashed border-gray-100 rounded-3xl">
                      <Beaker size={40} className="mx-auto text-gray-200 mb-3" />
                      <p className="text-sm text-gray-400 font-medium">No test cases yet</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'notes' && (
              <div className="space-y-8 animate-in fade-in duration-300">
                <div>
                  <h3 className="text-lg font-bold mb-3 flex items-center justify-between">
                    <span className="flex items-center gap-2"><Clock size={18} className="text-gray-400" /> Reflection</span>
                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Auto-saved to cloud</span>
                  </h3>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Capture your thoughts, pitfalls, and takeaways..."
                    className="w-full h-48 p-4 bg-gray-50 border rounded-2xl resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm leading-relaxed"
                  />
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-2 px-1">
                    <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                       <Palette size={16} className="text-blue-500" /> Architectural Drawing
                    </h3>
                    <button 
                      onClick={() => setShowDrawing(!showDrawing)}
                      className="px-3 py-1 bg-gray-900 text-white text-[10px] font-bold rounded-full hover:bg-black transition-all"
                    >
                      {showDrawing ? 'Minimize Canvas' : (drawing ? 'Edit Drawing' : 'Open Sketchpad')}
                    </button>
                  </div>

                  {showDrawing ? (
                    <div className="animate-in slide-in-from-top-4 duration-300">
                       <DrawingCanvas 
                        initialData={drawing} 
                        onSave={setDrawing} 
                        width={500}
                        height={350}
                      />
                    </div>
                  ) : drawing && (
                    <div className="relative group rounded-2xl border overflow-hidden bg-gray-50 hover:border-blue-200 transition-all">
                      <img src={drawing} alt="Design" className="w-full h-auto max-h-64 object-contain mx-auto" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-4 transition-all">
                        <button onClick={() => setShowDrawing(true)} className="p-3 bg-white rounded-full text-gray-900 hover:scale-110 transition-all font-bold text-xs uppercase">Edit</button>
                        <button onClick={() => { setDrawing(''); }} className="p-3 bg-red-500 rounded-full text-white hover:scale-110 transition-all font-bold text-xs uppercase">Delete</button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-4 pt-4 border-t">
                  <div className="flex items-center justify-between mb-2 px-1">
                    <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                       <Paperclip size={16} className="text-orange-500" /> Attachments (PDF/Images)
                    </h3>
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 text-gray-700 rounded-full text-[10px] font-bold hover:bg-gray-200 transition-all"
                    >
                      <Plus size={14} /> Upload File
                    </button>
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      className="hidden" 
                      multiple 
                      accept="image/*,.pdf" 
                      onChange={handleFileUpload} 
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {attachments.map(file => (
                      <div key={file.id} className="group p-3 bg-gray-50 border rounded-xl flex items-center gap-3 relative hover:border-orange-200 transition-all">
                        <button 
                          onClick={() => removeAttachment(file.id)}
                          className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all shadow-md"
                        >
                          <X size={12} />
                        </button>
                        <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-gray-400 ring-1 ring-gray-100">
                          {file.type.startsWith('image/') ? <ImageIcon size={20} /> : <FileText size={20} />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-gray-900 truncate">{file.name}</p>
                          <p className="text-[10px] text-gray-400">{(file.size / 1024).toFixed(1)} KB</p>
                        </div>
                        <a 
                          href={file.url} 
                          download={file.name}
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-white rounded-lg transition-all"
                        >
                          <Download size={14} />
                        </a>
                      </div>
                    ))}
                    {attachments.length === 0 && (
                      <div className="col-span-2 text-center py-8 bg-gray-50 border-2 border-dashed border-gray-200 rounded-2xl">
                        <Paperclip size={24} className="mx-auto text-gray-300 mb-2" />
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Supports PDFs & Images</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
          </Panel>
          <PanelResizeHandle className="w-1 bg-gray-200 hover:bg-blue-500 transition-colors" />

        {/* IDE & Output Panel */}
        <Panel defaultSize={40} minSize={30} className="bg-gray-900 flex flex-col">
          <div className="flex-1">
            <Editor
              height="100%"
              language={selectedLanguage}
              value={code}
              theme="vs-dark"
              onChange={(value) => setCode(value || '')}
              options={{
                fontSize: 14,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                automaticLayout: true,
                padding: { top: 20 },
                fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
              }}
            />
          </div>
          
          {/* Output Section */}
          <div className="h-1/3 border-t border-gray-800 bg-[#1e1e1e] flex flex-col font-mono">
            <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800 bg-black/20">
              <span className="text-[10px] uppercase tracking-widest font-bold text-gray-500 flex items-center gap-2">
                <Terminal size={14} /> Console Output
              </span>
              <div className="flex items-center gap-4">
                {rateLimit && (
                  <span className="text-[10px] text-gray-400 bg-gray-800/50 px-2 py-0.5 rounded border border-gray-700">
                    API Usage: {rateLimit.limit - rateLimit.remaining} / {rateLimit.limit}
                  </span>
                )}
                <button onClick={() => setOutput('')} className="text-[10px] text-gray-500 hover:text-white uppercase transition-colors">Clear</button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 flex gap-6">
              {/* Stdout */}
              <div className="flex-1 text-xs text-blue-300 whitespace-pre-wrap leading-relaxed">
                {output || 'Click "Run" to execute and see output...'}
              </div>
              
              {/* Test Results */}
              {testResults.length > 0 && (
                <div className="w-1/3 border-l border-gray-800 pl-4 space-y-3">
                  <span className="text-[10px] uppercase font-bold text-gray-400 flex items-center gap-2">
                    <Beaker size={14} /> Tests
                  </span>
                  {testResults.map((res, idx) => (
                    <div key={idx} className={cn(
                      "p-2 rounded-lg border text-[10px]",
                      res.passed ? "bg-green-500/10 border-green-500/20 text-green-400" : "bg-red-500/10 border-red-500/20 text-red-400"
                    )}>
                      <div className="font-bold mb-1">Case {idx + 1}: {res.passed ? 'PASSED' : 'FAILED'}</div>
                      <div className="opacity-70">In: {res.input}</div>
                      <div className="opacity-70">Exp: {res.expected}</div>
                      <div className="opacity-70">Got: {res.actual}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          </Panel>
          {isAiPanelOpen && (
            <>
              <PanelResizeHandle className="w-1 bg-gray-200 hover:bg-blue-500 transition-colors" />
              <Panel defaultSize={30} minSize={20}>
                <DsaAiChatPanel code={code} problemDescription={question.description} onClose={() => setIsAiPanelOpen(false)} />
              </Panel>
            </>
          )}
        </PanelGroup>
      </div>
    </div>
  );
};
