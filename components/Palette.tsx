import React from 'react';
import { C64_PALETTE } from '../constants';

interface PaletteProps {
  activeColor: number;
  onColorSelect: (colorIndex: number) => void;
}

const Palette: React.FC<PaletteProps> = ({ activeColor, onColorSelect }) => {
  return (
    <div className="w-48 bg-[#2d2d2d] flex flex-col border-l border-[#444] z-10 shadow-xl">
      <div className="p-3 border-b border-[#444] bg-[#252525]">
        <h2 className="text-[#AAFFEE] font-bold text-sm mb-1">PALETTE</h2>
        <div className="text-[#777] text-[10px]">C64 STANDARD</div>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        <div className="grid grid-cols-2 gap-2">
          {C64_PALETTE.map((color) => (
            <button
              key={color.id}
              onClick={() => onColorSelect(color.id)}
              className={`flex items-center gap-2 p-1 rounded border transition-all
                ${activeColor === color.id 
                  ? 'border-white bg-[#444] shadow-[inset_0_0_10px_rgba(0,0,0,0.5)]' 
                  : 'border-transparent hover:bg-[#333]'
                }`}
            >
              <div 
                className="w-6 h-6 border border-[#000] shadow-sm"
                style={{ backgroundColor: color.hex }}
              />
              <div className="flex flex-col items-start overflow-hidden">
                <span className={`text-[10px] leading-tight truncate w-full ${activeColor === color.id ? 'text-white' : 'text-[#aaa]'}`}>
                  {color.name}
                </span>
                <span className="text-[9px] text-[#555] font-mono">{color.hex}</span>
              </div>
            </button>
          ))}
        </div>
      </div>
      
      <div className="p-3 border-t border-[#444] bg-[#252525]">
        <div className="flex items-center gap-2">
           <div 
              className="w-8 h-8 border border-white shadow-md"
              style={{ backgroundColor: C64_PALETTE[activeColor].hex }}
           />
           <div className="flex flex-col">
             <span className="text-xs text-[#888]">Active Color</span>
             <span className="text-sm font-bold text-white">{C64_PALETTE[activeColor].name}</span>
           </div>
        </div>
      </div>
    </div>
  );
};

export default Palette;
