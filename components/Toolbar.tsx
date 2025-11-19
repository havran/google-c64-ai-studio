import React from 'react';
import { ToolType } from '../types';
import { TOOL_ICONS } from '../constants';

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
}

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
  setBrushSize
}) => {
  return (
    <div className="w-16 bg-[#2d2d2d] flex flex-col items-center py-4 border-r border-[#444] z-10 shadow-xl">
      <div className="mb-6 font-bold text-[#AAFFEE] text-xs text-center border-b border-[#444] pb-2 w-full">
        TOOLS
      </div>
      
      <div className="flex flex-col gap-2 w-full px-2">
        {Object.values(ToolType).map((tool) => (
          <button
            key={tool}
            onClick={() => onToolSelect(tool)}
            className={`w-full aspect-square flex items-center justify-center rounded text-xl transition-all
              ${activeTool === tool 
                ? 'bg-[#0088FF] text-white shadow-[0_0_10px_rgba(0,136,255,0.5)]' 
                : 'bg-[#333] text-[#888] hover:bg-[#444] hover:text-white'
              }`}
            title={tool}
          >
            {TOOL_ICONS[tool]}
          </button>
        ))}
      </div>

      <div className="mt-6 w-full px-2 flex flex-col items-center gap-2 border-t border-[#444] pt-4">
        <div className="text-[10px] text-[#888] uppercase">Size: {brushSize}</div>
        <input 
          type="range" 
          min="1" 
          max="8" 
          value={brushSize} 
          onChange={(e) => setBrushSize(parseInt(e.target.value))}
          className="w-full accent-[#0088FF] h-1"
        />
      </div>

      <div className="mt-auto flex flex-col gap-2 w-full px-2 pb-4">
        <div className="w-full border-b border-[#444] mb-2" />
        
        <label
          className="p-2 rounded text-center text-xl bg-[#444] text-[#AAFFEE] hover:bg-[#0088FF] hover:text-white transition-colors cursor-pointer block"
          title="Import .PRG/.KOA (Koala Format)"
        >
          📂
          <input 
            type="file" 
            accept=".prg,.koa,.kla"
            onChange={onLoad}
            className="hidden" 
          />
        </label>

        <div className="flex gap-1 w-full">
          <button
            onClick={onSave}
            className="flex-1 p-2 rounded text-center text-lg bg-[#444] text-[#AAFFEE] hover:bg-[#0088FF] hover:text-white transition-colors"
            title="Export Raw Koala Data (.prg)"
          >
            💾
          </button>
          <button
            onClick={onExportExe}
            className="flex-1 p-2 rounded text-center text-lg bg-[#444] text-[#FF7777] hover:bg-[#CC44CC] hover:text-white transition-colors font-bold"
            title="Export Self-Running Executable (.prg)"
          >
            ▶
          </button>
        </div>
        
        <button
          onClick={onUndo}
          disabled={!canUndo}
          className={`p-2 rounded text-center text-xs font-bold
            ${canUndo 
              ? 'bg-[#444] text-white hover:bg-[#555]' 
              : 'bg-[#222] text-[#444] cursor-not-allowed'
            }`}
        >
          UNDO
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          className={`p-2 rounded text-center text-xs font-bold
            ${canRedo 
              ? 'bg-[#444] text-white hover:bg-[#555]' 
              : 'bg-[#222] text-[#444] cursor-not-allowed'
            }`}
        >
          REDO
        </button>
      </div>
    </div>
  );
};

export default Toolbar;