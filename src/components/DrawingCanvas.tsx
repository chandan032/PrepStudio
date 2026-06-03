import React, { useRef, useState, useEffect } from 'react';
import { Stage, Layer, Line } from 'react-konva';
import { Trash2, Undo, Eraser, Pencil } from 'lucide-react';

interface DrawingCanvasProps {
  initialData?: string;
  onSave: (dataUrl: string) => void;
  width?: number;
  height?: number;
}

export const DrawingCanvas: React.FC<DrawingCanvasProps> = ({ initialData, onSave, width = 600, height = 300 }) => {
  const [tool, setTool] = useState('pencil');
  const [lines, setLines] = useState<any[]>([]);
  const isDrawing = useRef(false);

  const handleMouseDown = (e: any) => {
    isDrawing.current = true;
    const pos = e.target.getStage().getPointerPosition();
    setLines([...lines, { tool, points: [pos.x, pos.y] }]);
  };

  const handleMouseMove = (e: any) => {
    if (!isDrawing.current) return;
    const stage = e.target.getStage();
    const point = stage.getPointerPosition();
    let lastLine = lines[lines.length - 1];
    lastLine.points = lastLine.points.concat([point.x, point.y]);
    lines.splice(lines.length - 1, 1, lastLine);
    setLines(lines.concat());
  };

  const handleMouseUp = () => {
    isDrawing.current = false;
    const stage = stageRef.current;
    if (stage) {
      onSave(stage.toDataURL());
    }
  };

  const stageRef = useRef<any>(null);

  const handleClear = () => {
    setLines([]);
    onSave('');
  };

  const handleUndo = () => {
    const newLines = lines.slice(0, -1);
    setLines(newLines);
    if (stageRef.current) {
        // Wait for re-render then save? better save on every change
    }
  };

  useEffect(() => {
    if (initialData === '') {
        setLines([]);
    }
    // We don't load dataUrl back to lines easily without complex parsing, 
    // but for simple cases we just persist the sequence of lines if we want to edit.
    // However, the prompt says "draw something which can be saved". 
    // I'll stick to lines state for editing, and export dataUrl for viewing/storing.
  }, [initialData]);

  // Save when lines change
  useEffect(() => {
    if (stageRef.current && lines.length > 0) {
        // Debounce might be good, but let's see
        const timeout = setTimeout(() => {
            onSave(stageRef.current.toDataURL());
        }, 500);
        return () => clearTimeout(timeout);
    }
  }, [lines, onSave]);

  return (
    <div className="border rounded-2xl bg-white overflow-hidden shadow-sm">
      <div className="flex items-center justify-between px-4 py-2 border-b bg-gray-50">
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setTool('pencil')}
            className={`p-2 rounded-lg transition-all ${tool === 'pencil' ? 'bg-blue-100 text-blue-600' : 'hover:bg-gray-100 text-gray-500'}`}
            title="Pencil"
          >
            <Pencil size={16} />
          </button>
          <button 
            onClick={() => setTool('eraser')}
            className={`p-2 rounded-lg transition-all ${tool === 'eraser' ? 'bg-blue-100 text-blue-600' : 'hover:bg-gray-100 text-gray-500'}`}
            title="Eraser"
          >
            <Eraser size={16} />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleUndo} className="p-2 hover:bg-gray-100 rounded-lg text-gray-500" title="Undo">
            <Undo size={16} />
          </button>
          <button onClick={handleClear} className="p-2 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-500" title="Clear All">
            <Trash2 size={16} />
          </button>
        </div>
      </div>
      <div className="bg-gray-50 flex justify-center cursor-crosshair">
        <Stage
          width={width}
          height={height}
          onMouseDown={handleMouseDown}
          onMousemove={handleMouseMove}
          onMouseup={handleMouseUp}
          onTouchStart={handleMouseDown}
          onTouchMove={handleMouseMove}
          onTouchEnd={handleMouseUp}
          ref={stageRef}
        >
          <Layer>
            {lines.map((line, i) => (
              <Line
                key={i}
                points={line.points}
                stroke="#3b82f6"
                strokeWidth={line.tool === 'eraser' ? 20 : 3}
                tension={0.5}
                lineCap="round"
                lineJoin="round"
                globalCompositeOperation={
                  line.tool === 'eraser' ? 'destination-out' : 'source-over'
                }
              />
            ))}
          </Layer>
        </Stage>
      </div>
    </div>
  );
};
