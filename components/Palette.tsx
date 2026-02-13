
import React from 'react';
import { C64_PALETTE } from '../constants';

interface PaletteProps {
  activeColor: number;
  onColorSelect: (colorIndex: number) => void;
}

const Palette: React.FC<PaletteProps> = ({ activeColor, onColorSelect }) => {
  return (
    <div className="w-56 bg-[#1e293b] flex flex-col border-l border-slate-700/50 z-20 shadow-2xl">
      <div className="p-4 border-b border-slate-700/50 bg-[#0f172a]">
        <h2 className="text-slate-200 font-bold text-xs tracking-widest uppercase mb-1">C64 Palette</h2>
        <div className="text-slate-500 text-[9px] font-mono">ATTRIBUTE CONSTRAINED</div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="grid grid-cols-2 gap-2">
          {C64_PALETTE.map((color) => (
            <button
              key={color.id}
              onClick={() => onColorSelect(color.id)}
              className={`group relative flex flex-col items-center p-2 rounded-xl border transition-all duration-200
                ${activeColor === color.id 
                  ? 'border-blue-500 bg-blue-500/10 shadow-[0_0_15px_rgba(59,130,246,0.2)]' 
                  : 'border-slate-700 hover:border-slate-500 hover:bg-slate-800'
                }`}
            >
              {color.id === 0 && (
                <div className="absolute top-1 right-1 px-1 bg-slate-900 rounded text-[7px] text-blue-400 border border-blue-500/30">BG</div>
              )}
              <div 
                className={`w-full aspect-square rounded-lg border-2 mb-2 transition-transform group-hover:scale-105
                  ${activeColor === color.id ? 'border-white' : 'border-black/20'}`}
                style={{ backgroundColor: color.hex }}
              />
              <span className={`text-[9px] font-bold truncate w-full text-center tracking-tight
                ${activeColor === color.id ? 'text-blue-300' : 'text-slate-400'}`}>
                {color.name.toUpperCase()}
              </span>
            </button>
          ))}
        </div>
      </div>
      
      <div className="p-4 border-t border-slate-700/50 bg-[#0f172a]">
        <div className="flex items-center gap-3">
           <div 
              className="w-10 h-10 rounded-xl border-2 border-slate-200 shadow-xl shadow-black/50"
              style={{ backgroundColor: C64_PALETTE[activeColor].hex }}
           />
           <div className="flex flex-col">
             <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Active Color</span>
             <span className="text-xs font-bold text-white font-mono">#{activeColor} {C64_PALETTE[activeColor].hex}</span>
           </div>
        </div>
      </div>
    </div>
  );
};

export default Palette;
