
import React from 'react';
import { ToolType } from '../types';

interface ToolbarProps {
  activeTool: ToolType;
  onToolSelect: (tool: ToolType) => void;
  onUndo: () => void;
  onRedo: () => void;
  onSave: () => void;
  onExportExe: () => void;
  onLoad: (e: React.ChangeEvent<HTMLInputElement>) => void;
  canUndo: boolean;
  canRedo: boolean;
  brushSize: number;
  setBrushSize: (size: number) => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

const Icon = ({ name }: { name: string }) => {
  switch (name) {
    case ToolType.PENCIL: return <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>;
    case ToolType.BRUSH: return <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9.06 11.9 8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08"/><path d="M7.07 14.94c-3.91 3.91-3.91 10.24 0 14.15"/><path d="M9 11 4.7 15.3a2 2 0 0 0 0 2.8l2.2 2.2a2 2 0 0 0 2.8 0L14 16"/><path d="m11 13 4 4"/></svg>;
    case ToolType.ERASER: return <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="m22 21H7"/><path d="m5 11 9 9"/></svg>;
    case ToolType.FILL: return <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2c.8.8 2 .8 2.8 0L19 11Z"/><path d="m5 7 5 5"/><path d="m21 15-3.5 3.5c-.8.8-2 .8-2.8 0L11 15"/></svg>;
    case ToolType.EYEDROPPER: return <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m2 22 7.5-7.5"/><path d="M11 11.5a4.5 4.5 0 0 1 6.4-6.4l1.1 1.1a4.5 4.5 0 0 1-6.4 6.4L11 11.5Z"/><path d="m15 5.1 3.5 3.5"/><path d="m8.5 15.5-1-1"/></svg>;
    case ToolType.PAN: return <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 11V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v0"/><path d="M14 10V4a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v0"/><path d="M10 10.5V6a2 2 0 0 0-2-2v0a2 2 0 0 0-2 2v0"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/><path d="M6 10v0a2 2 0 0 1 2 2v1"/></svg>;
    case 'GRID': return <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/><path d="M15 3v18"/></svg>;
    case 'ZOOM_IN': return <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>;
    case 'ZOOM_OUT': return <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/></svg>;
    default: return null;
  }
};

const Toolbar: React.FC<ToolbarProps> = ({
  activeTool,
  onToolSelect,
  onUndo,
  onRedo,
  onSave,
  onExportExe,
  onLoad,
  canUndo,
  canRedo,
  brushSize,
  setBrushSize,
  showGrid,
  onToggleGrid,
  onZoomIn,
  onZoomOut
}) => {
  return (
    <div className="w-16 bg-[#1e293b] flex flex-col items-center py-6 border-r border-slate-700/50 z-20 shadow-2xl">
      <div className="flex flex-col gap-3 w-full px-2">
        {Object.values(ToolType).map((tool) => (
          <button
            key={tool}
            onClick={() => onToolSelect(tool)}
            className={`w-full aspect-square flex items-center justify-center rounded-xl transition-all duration-200
              ${activeTool === tool 
                ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30 scale-105' 
                : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            title={tool}
          >
            <Icon name={tool} />
          </button>
        ))}
      </div>

      <div className="mt-8 w-full px-3 flex flex-col items-center gap-3 border-t border-slate-700/50 pt-6">
        <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Size</div>
        <input 
          type="range" 
          min="1" 
          max="8" 
          value={brushSize} 
          onChange={(e) => setBrushSize(parseInt(e.target.value))}
          className="w-full accent-blue-500 h-1 cursor-pointer bg-slate-700 rounded-lg appearance-none"
        />
        <div className="text-[10px] text-blue-400 font-mono">{brushSize}px</div>
      </div>

      <div className="mt-4 flex flex-col gap-2 w-full px-2">
        <button
          onClick={onToggleGrid}
          className={`w-full aspect-square flex items-center justify-center rounded-xl transition-all
            ${showGrid ? 'bg-slate-700 text-blue-400' : 'text-slate-500 hover:text-slate-300'}`}
          title="Toggle Grid (G)"
        >
          <Icon name="GRID" />
        </button>
        <button onClick={onZoomIn} className="w-full aspect-square flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-300 transition-all" title="Zoom In">
          <Icon name="ZOOM_IN" />
        </button>
        <button onClick={onZoomOut} className="w-full aspect-square flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-300 transition-all" title="Zoom Out">
          <Icon name="ZOOM_OUT" />
        </button>
      </div>

      <div className="mt-auto flex flex-col gap-3 w-full px-2 pb-2">
        <div className="w-full border-t border-slate-700/50 my-2" />
        
        <button
          onClick={onUndo}
          disabled={!canUndo}
          className={`p-2.5 rounded-lg flex items-center justify-center transition-all
            ${canUndo 
              ? 'text-slate-300 hover:bg-slate-800' 
              : 'text-slate-700 cursor-not-allowed opacity-30'
            }`}
          title="Undo (Ctrl+Z)"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-15 9 9 0 0 0-6 2.3L3 13"/></svg>
        </button>
        
        <button
          onClick={onRedo}
          disabled={!canRedo}
          className={`p-2.5 rounded-lg flex items-center justify-center transition-all
            ${canRedo 
              ? 'text-slate-300 hover:bg-slate-800' 
              : 'text-slate-700 cursor-not-allowed opacity-30'
            }`}
          title="Redo (Ctrl+Shift+Z)"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-15 9 9 0 0 1 6 2.3L21 13"/></svg>
        </button>

        <label className="p-2.5 rounded-lg flex items-center justify-center text-slate-300 hover:bg-slate-800 transition-all cursor-pointer" title="Import Koala">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
          <input type="file" accept=".prg,.koa,.kla" onChange={onLoad} className="hidden" />
        </label>

        <button onClick={onSave} className="p-2.5 rounded-lg flex items-center justify-center text-slate-300 hover:bg-blue-600 hover:text-white transition-all" title="Export Koala">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
        </button>

        <button onClick={onExportExe} className="p-2.5 rounded-lg flex items-center justify-center bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white transition-all shadow-lg shadow-rose-500/5" title="Run (Export Executable)">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
        </button>
      </div>
    </div>
  );
};

export default Toolbar;
