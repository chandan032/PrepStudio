import React, { useState, useEffect, useRef } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { X, Save, Edit, PenTool, Type, Eraser, Trash2, Paperclip, File as FileIcon, Image as ImageIcon, Download, Plus, Square, Circle, ArrowRight, Bot } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Stage, Layer, Line, Rect as KRect, Circle as KCircle, Arrow as KArrow, Text as KText, Image as KImage } from 'react-konva';

const BackgroundImage = ({ url }: { url: string }) => {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!url) return;
    const image = new window.Image();
    image.src = url;
    image.onload = () => setImg(image);
  }, [url]);
  return img ? <KImage image={img} width={1500} height={1000} /> : null;
};

import { Attachment } from '../../types';
import { Panel, Group as PanelGroup, Separator as PanelResizeHandle } from 'react-resizable-panels';
import { SystemSageChatPanel } from './SystemSageChatPanel';

type Tool = 'pen' | 'eraser' | 'rect' | 'circle' | 'arrow' | 'text';

type ShapeInfo = {
  type: 'line' | 'rect' | 'circle' | 'arrow' | 'text';
  points?: number[];
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  radius?: number;
  tool?: 'pen' | 'eraser';
  text?: string;
};

export function SystemDesignEditor({ noteId, onClose }: { noteId?: string, onClose: () => void }) {
  const { systemDesignNotes, addSystemDesignNote, updateSystemDesignNote } = useAppStore();
  const note = systemDesignNotes.find(n => n.id === noteId);

  const [title, setTitle] = useState(note?.title || '');
  const [topic, setTopic] = useState(note?.topic || '');
  const [content, setContent] = useState(note?.content || '');
  const [drawing, setDrawing] = useState<string | undefined>(note?.drawing);
  const [attachments, setAttachments] = useState<Attachment[]>(note?.attachments || []);
  const [shapes, setShapes] = useState<ShapeInfo[]>([]);
  const [isDrawingMode, setIsDrawingMode] = useState(false);
  const [tool, setTool] = useState<Tool>('pen');
  const [textInput, setTextInput] = useState<{ x: number, y: number, value: string } | null>(null);
  const [isAiPanelOpen, setIsAiPanelOpen] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isDrawing = useRef(false);
  const stageRef = useRef<any>(null);

  useEffect(() => {
    if (drawing && !shapes.length) {
      // Background image loaded handles previous drawing state
    }
  }, [drawing]);

  const handleSave = () => {
    let finalDrawing = drawing;
    if (isDrawingMode && stageRef.current) {
      finalDrawing = stageRef.current.toDataURL();
    }

    if (!title.trim()) {
      alert('Please provide a title for your note.');
      return;
    }

    if (finalDrawing && finalDrawing.length > 1000000) {
      alert('Drawing is too large to save. Please try clearing some space.');
      return;
    }

    const payload = {
      title,
      topic,
      content,
      drawing: finalDrawing,
      attachments
    };

    if (noteId) {
      updateSystemDesignNote(noteId, payload);
    } else {
      addSystemDesignNote(payload);
    }
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const currentTotalSize = attachments.reduce((sum, a) => sum + (a.size || 0), 0);
      
      if (currentTotalSize + file.size > 600 * 1024) {
        alert("Total attachment size must be under 600KB.");
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          const newAttachment: Attachment = {
            id: crypto.randomUUID(),
            name: file.name,
            type: file.type,
            size: file.size,
            url: event.target.result as string
          };
          setAttachments(prev => [...prev, newAttachment]);
        }
      };
      reader.readAsDataURL(file);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleMouseDown = (e: any) => {
    if (textInput) {
      return;
    }

    const pos = e.target.getStage().getPointerPosition();
    
    if (tool === 'text') {
      return; // Handled on mouseUp to prevent autoFocus immediate blur
    }

    isDrawing.current = true;
    
    if (tool === 'pen' || tool === 'eraser') {
      setShapes([...shapes, { type: 'line', tool, points: [pos.x, pos.y] }]);
    } else if (tool === 'rect') {
      setShapes([...shapes, { type: 'rect', x: pos.x, y: pos.y, width: 0, height: 0 }]);
    } else if (tool === 'circle') {
      setShapes([...shapes, { type: 'circle', x: pos.x, y: pos.y, radius: 0 }]);
    } else if (tool === 'arrow') {
      setShapes([...shapes, { type: 'arrow', points: [pos.x, pos.y, pos.x, pos.y] }]);
    }
  };

  const handleMouseMove = (e: any) => {
    if (!isDrawing.current || shapes.length === 0) return;
    
    const stage = e.target.getStage();
    const point = stage.getPointerPosition();
    let currentShape = { ...shapes[shapes.length - 1] };
    
    if (currentShape.type === 'line' && currentShape.points) {
      currentShape.points = currentShape.points.concat([point.x, point.y]);
    } else if (currentShape.type === 'rect') {
      currentShape.width = point.x - (currentShape.x || 0);
      currentShape.height = point.y - (currentShape.y || 0);
    } else if (currentShape.type === 'circle') {
      const dx = point.x - (currentShape.x || 0);
      const dy = point.y - (currentShape.y || 0);
      currentShape.radius = Math.sqrt(dx * dx + dy * dy);
    } else if (currentShape.type === 'arrow' && currentShape.points) {
      currentShape.points = [currentShape.points[0], currentShape.points[1], point.x, point.y];
    }
    
    shapes.splice(shapes.length - 1, 1, currentShape);
    setShapes([...shapes]);
  };

  const handleMouseUp = (e: any) => {
    if (tool === 'text') {
      if (!textInput) {
        const pos = e.target.getStage().getPointerPosition();
        if (pos) setTextInput({ x: pos.x, y: pos.y, value: '' });
      }
      return;
    }
    isDrawing.current = false;
  };

  const handleAddToNotes = (mdText: string) => {
    setContent(prev => {
      const prefix = prev.trim() ? prev + '\n\n' : '';
      return prefix + `### System Sage Advice\n${mdText}`;
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-center items-center bg-black/20 backdrop-blur-sm p-4 md:p-8">
      <div className="w-full h-full max-w-7xl bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        <header className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-white z-10 shrink-0">
          <div>
            <h2 className="text-xl font-bold text-gray-900">{noteId ? 'Edit Note' : 'New Note'}</h2>
            <p className="text-xs text-gray-500 mt-1">Capture architecture and key patterns</p>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsAiPanelOpen(!isAiPanelOpen)}
              className={cn(
                "px-3 py-2 text-sm font-bold rounded-xl transition-colors flex items-center gap-2 border",
                isAiPanelOpen ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
              )}
            >
               <Bot size={16} /> System Sage
            </button>
            <button 
              onClick={handleSave}
              className="px-4 py-2 bg-blue-600 text-white font-bold text-sm rounded-xl hover:bg-blue-700 transition shadow-sm flex items-center gap-2"
            >
              <Save size={16} /> Save
            </button>
            <button 
              onClick={onClose}
              className="p-2 bg-gray-100 hover:bg-gray-200 rounded-xl text-gray-500 transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-hidden flex">
          <PanelGroup id="system-design-group" autoSave="sys-design-layout" orientation="horizontal">
            <Panel defaultSize={60} minSize={30} className="flex flex-col bg-[#FDFDFD]">
              <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">
                <div>
                  <input 
                    type="text"
                    placeholder="Title (e.g., Discord Architecture)"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full text-3xl font-bold text-gray-900 placeholder:text-gray-300 border-none outline-none bg-transparent"
                  />
                </div>
                
                <div>
                  <input 
                    type="text"
                    placeholder="Topic (e.g., Messaging, Microservices)"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full max-w-sm px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-300 font-bold text-gray-700 placeholder:text-gray-400 placeholder:font-normal"
                  />
                </div>

                <div className="flex gap-4 border-b border-gray-100 pb-2">
                  <button
                    onClick={() => setIsDrawingMode(false)}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-colors",
                      !isDrawingMode ? "bg-blue-50 text-blue-700" : "text-gray-400 hover:bg-gray-50"
                    )}
                  >
                    <Type size={16} /> Text Notes
                  </button>
                  <button
                    onClick={() => setIsDrawingMode(true)}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-colors",
                      isDrawingMode ? "bg-purple-50 text-purple-700" : "text-gray-400 hover:bg-gray-50"
                    )}
                  >
                    <PenTool size={16} /> Web Canvas
                  </button>
                </div>

                {!isDrawingMode ? (
                  <textarea 
                    placeholder="Write your notes here... (Markdown supported mentally)"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="w-full min-h-[300px] p-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:ring-2 focus:ring-blue-100 resize-none leading-relaxed text-gray-700 font-medium"
                  />
                ) : (
                  <div className="space-y-4">
                    <div className="flex gap-2 p-1 bg-white border border-gray-100 rounded-xl shadow-sm inline-flex">
                      <button onClick={() => setTool('pen')} className={cn("p-2 rounded-lg transition-colors", tool === 'pen' ? "bg-purple-100 text-purple-700" : "text-gray-400 hover:bg-gray-50")} title="Pen">
                        <Edit size={16} />
                      </button>
                      <button onClick={() => setTool('rect')} className={cn("p-2 rounded-lg transition-colors", tool === 'rect' ? "bg-purple-100 text-purple-700" : "text-gray-400 hover:bg-gray-50")} title="Rectangle">
                        <Square size={16} />
                      </button>
                      <button onClick={() => setTool('circle')} className={cn("p-2 rounded-lg transition-colors", tool === 'circle' ? "bg-purple-100 text-purple-700" : "text-gray-400 hover:bg-gray-50")} title="Circle">
                        <Circle size={16} />
                      </button>
                      <button onClick={() => setTool('arrow')} className={cn("p-2 rounded-lg transition-colors", tool === 'arrow' ? "bg-purple-100 text-purple-700" : "text-gray-400 hover:bg-gray-50")} title="Arrow">
                         <ArrowRight size={16} />
                      </button>
                      <button onClick={() => setTool('text')} className={cn("p-2 rounded-lg transition-colors", tool === 'text' ? "bg-purple-100 text-purple-700" : "text-gray-400 hover:bg-gray-50")} title="Text">
                        <Type size={16} />
                      </button>
                      <button onClick={() => setTool('eraser')} className={cn("p-2 rounded-lg transition-colors", tool === 'eraser' ? "bg-purple-100 text-purple-700" : "text-gray-400 hover:bg-gray-50")} title="Eraser">
                        <Eraser size={16} />
                      </button>
                      <div className="w-px bg-gray-200 my-1 mx-1"></div>
                      <button onClick={() => { setShapes([]); setDrawing(undefined); }} className="p-2 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors" title="Clear Canvas">
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <div className="border border-gray-100 rounded-2xl overflow-hidden bg-white shadow-inner flex items-center justify-center relative" style={{ height: "450px" }}>
                       <Stage
                          width={1500}
                          height={1000}
                          onMouseDown={handleMouseDown}
                          onMousemove={handleMouseMove}
                          onMouseup={handleMouseUp}
                          ref={stageRef}
                          className="absolute inset-0 cursor-crosshair"
                        >
                          <Layer>
                            {drawing && shapes.length >= 0 && <BackgroundImage url={drawing} />}
                            {shapes.map((shape, i) => {
                              if (shape.type === 'line' && shape.points) {
                                return (
                                  <Line
                                    key={i}
                                    points={shape.points}
                                    stroke="#6b21a8"
                                    strokeWidth={shape.tool === 'eraser' ? 20 : 3}
                                    tension={0.5}
                                    lineCap="round"
                                    globalCompositeOperation={shape.tool === 'eraser' ? 'destination-out' : 'source-over'}
                                  />
                                );
                              } else if (shape.type === 'rect') {
                                return (
                                  <KRect
                                    key={i}
                                    x={shape.x}
                                    y={shape.y}
                                    width={shape.width}
                                    height={shape.height}
                                    stroke="#6b21a8"
                                    strokeWidth={3}
                                    cornerRadius={4}
                                  />
                                );
                              } else if (shape.type === 'circle') {
                                return (
                                  <KCircle
                                    key={i}
                                    x={shape.x}
                                    y={shape.y}
                                    radius={shape.radius}
                                    stroke="#6b21a8"
                                    strokeWidth={3}
                                  />
                                );
                              } else if (shape.type === 'arrow' && shape.points) {
                                return (
                                  <KArrow
                                    key={i}
                                    points={shape.points}
                                    stroke="#6b21a8"
                                    fill="#6b21a8"
                                    strokeWidth={3}
                                  />
                                );
                              } else if (shape.type === 'text' && shape.text) {
                                return (
                                  <KText
                                    key={i}
                                    text={shape.text}
                                    x={shape.x}
                                    y={shape.y}
                                    fontSize={16}
                                    fontFamily="sans-serif"
                                    fill="#6b21a8"
                                  />
                                );
                              }
                              return null;
                            })}
                          </Layer>
                       </Stage>
                       {textInput && (
                         <textarea
                           autoFocus
                           onMouseDown={(e) => e.stopPropagation()}
                           className="absolute z-50 p-2 text-purple-900 bg-white/90 border-2 border-purple-500 shadow-xl outline-none resize-none rounded-lg font-sans"
                           style={{
                             left: textInput.x,
                             top: textInput.y,
                             fontSize: '16px',
                             minWidth: '200px',
                             minHeight: '60px'
                           }}
                           placeholder="Type your text here... (Enter to save)"
                           defaultValue=""
                           onKeyDown={(e) => {
                             e.stopPropagation();
                             if (e.key === 'Enter' && !e.shiftKey) {
                               e.preventDefault();
                               e.currentTarget.blur();
                             } else if (e.key === 'Escape') {
                               setTextInput(null);
                             }
                           }}
                           onBlur={(e) => {
                             const val = e.target.value.trim();
                             if (val) {
                               setShapes(prev => [...prev, { type: 'text', x: textInput.x, y: textInput.y, text: val }]);
                             }
                             setTextInput(null);
                           }}
                         />
                       )}
                    </div>
                  </div>
                )}
                
                <div className="mt-8 pt-6 border-t border-gray-100">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                      <Paperclip size={16} /> Attachments
                    </h3>
                    <div>
                      <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*,.pdf" />
                      <button onClick={() => fileInputRef.current?.click()} className="px-3 py-1.5 bg-gray-100 text-gray-700 text-xs font-bold rounded-lg hover:bg-gray-200 transition flex items-center gap-2">
                        <Plus size={14} /> Add File
                      </button>
                    </div>
                  </div>

                  {attachments.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {attachments.map((file, i) => (
                        <div key={file.id || i} className="p-3 bg-white border border-gray-100 flex items-start gap-3 rounded-xl shadow-sm group">
                          <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-lg shrink-0 overflow-hidden flex items-center justify-center">
                            {file.type.startsWith('image/') ? (
                              <img src={file.url} alt={file.name} className="w-full h-full object-cover" />
                            ) : (
                              <FileIcon size={20} />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-gray-900 truncate" title={file.name}>{file.name}</p>
                            <p className="text-xs text-gray-500">{(file.size / 1024).toFixed(1)} KB</p>
                          </div>
                          <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <a href={file.url} download={file.name} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded"><Download size={14} /></a>
                            <button onClick={() => setAttachments(prev => prev.filter(a => a.id !== file.id))} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"><Trash2 size={14} /></button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-6 text-center border-2 border-dashed border-gray-100 rounded-xl bg-gray-50/50">
                      <p className="text-sm text-gray-500 font-medium">No attachments yet.</p>
                      <p className="text-xs text-gray-400 mt-1">Upload images or PDFs (up to 600KB total).</p>
                    </div>
                  )}
                </div>
              </div>
            </Panel>
            
            {isAiPanelOpen && (
              <>
                <PanelResizeHandle className="w-1 bg-gray-200 hover:bg-blue-500 transition-colors" />
                <Panel defaultSize={40} minSize={25}>
                  <SystemSageChatPanel 
                    onClose={() => setIsAiPanelOpen(false)} 
                    onAddToNotes={handleAddToNotes} 
                  />
                </Panel>
              </>
            )}
          </PanelGroup>
        </div>
      </div>
    </div>
  );
}
