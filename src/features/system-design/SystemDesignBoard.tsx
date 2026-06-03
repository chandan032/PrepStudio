import React, { useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { SystemDesignNote } from '../../types';
import { Plus, Search, FileText, Image as ImageIcon, Link as LinkIcon, Edit2, Trash2 } from 'lucide-react';
import { SystemDesignEditor } from './SystemDesignEditor';
import { cn } from '../../utils/cn';

export function SystemDesignBoard() {
  const { systemDesignNotes, deleteSystemDesignNote } = useAppStore();
  const [search, setSearch] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('all');
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | undefined>();

  const filteredNotes = systemDesignNotes.filter(n => {
    const matchesSearch = n.title.toLowerCase().includes(search.toLowerCase()) || n.content.toLowerCase().includes(search.toLowerCase());
    const matchesTopic = selectedTopic === 'all' || n.topic === selectedTopic;
    return matchesSearch && matchesTopic;
  });

  const allTopics = Array.from(new Set(systemDesignNotes.map(n => n.topic).filter(Boolean))).sort();

  return (
    <div className="h-full flex flex-col bg-[#FDFDFD]">
      <header className="px-10 py-8 flex items-center justify-between sticky top-0 bg-white/80 backdrop-blur-md z-10 border-b border-gray-100">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-4">
            System Design Notes
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Your reference board for architecture and system design concepts
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input 
              type="text" 
              placeholder="Search notes..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 pr-4 py-2 bg-gray-100 border-none rounded-xl text-sm focus:ring-2 focus:ring-blue-500 transition-all w-64"
            />
          </div>
          <select 
            value={selectedTopic}
            onChange={(e) => setSelectedTopic(e.target.value)}
            className="px-4 py-2 bg-gray-100 border-none rounded-xl text-sm focus:ring-2 focus:ring-blue-500 transition-all font-medium appearance-none"
          >
            <option value="all">All Topics</option>
            {allTopics.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <button 
            onClick={() => {
              setEditingNoteId(undefined);
              setIsEditorOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-gray-900 text-white rounded-xl hover:bg-black transition-all shadow-lg shadow-gray-200 font-bold text-sm"
          >
            <Plus size={16} /> New Note
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredNotes.map(note => (
            <div 
              key={note.id} 
              className="group bg-white border border-gray-100 rounded-3xl p-6 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative flex flex-col cursor-pointer"
              onClick={() => {
                setEditingNoteId(note.id);
                setIsEditorOpen(true);
              }}
            >
              <div className="absolute top-4 right-4 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
                <button 
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteSystemDesignNote(note.id);
                  }}
                  className="p-2 bg-white shadow-sm border border-gray-100 rounded-lg text-gray-400 hover:text-red-600 transition-all"
                  title="Delete Note"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              <div className="flex-1">
                {note.topic && (
                  <span className="inline-block px-2 py-1 bg-purple-50 text-purple-600 rounded-md text-[10px] font-bold uppercase tracking-wider mb-3">
                    {note.topic}
                  </span>
                )}
                <h3 className="text-lg font-bold text-gray-900 mb-2 leading-tight">{note.title || 'Untitled Note'}</h3>
                <p className="text-sm text-gray-500 line-clamp-3 mb-4">{note.content}</p>
                
                {note.drawing && (
                  <div className="w-full h-32 bg-gray-50 rounded-xl overflow-hidden mb-4 border border-gray-100">
                    <img src={note.drawing} alt="Scribble" className="w-full h-full object-contain" />
                  </div>
                )}
              </div>

              <div className="mt-4 pt-4 border-t border-gray-50 flex items-center gap-4 text-gray-400">
                {note.attachments && note.attachments.length > 0 && (
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <ImageIcon size={14} />
                    {note.attachments.length}
                  </div>
                )}
                <div className="text-[10px] font-medium ml-auto">
                  {new Date(note.updatedAt).toLocaleDateString()}
                </div>
              </div>
            </div>
          ))}
        </div>
        
        {filteredNotes.length === 0 && (
          <div className="text-center py-20">
            <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center text-gray-400 mx-auto mb-4">
              <FileText size={32} />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">No notes found</h3>
            <p className="text-gray-500">Create a system design note to get started.</p>
          </div>
        )}
      </div>

      {isEditorOpen && (
        <SystemDesignEditor 
          noteId={editingNoteId}
          onClose={() => {
            setIsEditorOpen(false);
            setEditingNoteId(undefined);
          }}
        />
      )}
    </div>
  );
}
