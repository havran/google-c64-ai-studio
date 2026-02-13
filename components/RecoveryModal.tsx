
import React, { useEffect, useRef } from 'react';
import { C64_PALETTE, EDITOR_WIDTH, EDITOR_HEIGHT } from '../constants';

interface RecoveryModalProps {
  savedData: Uint8Array;
  onRecover: () => void;
  onDiscard: () => void;
}

const RecoveryModal: React.FC<RecoveryModalProps> = ({ savedData, onRecover, onDiscard }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = C64_PALETTE[0].hex;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let y = 0; y < EDITOR_HEIGHT; y++) {
      for (let x = 0; x < EDITOR_WIDTH; x++) {
        const colorIndex = savedData[y * EDITOR_WIDTH + x];
        if (colorIndex !== 0) {
          ctx.fillStyle = C64_PALETTE[colorIndex].hex;
          ctx.fillRect(x * 2, y, 2, 1);
        }
      }
    }
  }, [savedData]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-6">
      <div className="bg-[#1e293b] border border-slate-700 rounded-3xl p-8 max-w-md w-full shadow-2xl flex flex-col items-center gap-6 animate-in fade-in zoom-in duration-300">
        <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center text-blue-400 mb-2">
          <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        </div>
        
        <div className="text-center">
          <h2 className="text-2xl font-bold text-white mb-2">Unsaved Work Found</h2>
          <p className="text-slate-400 text-sm leading-relaxed">
            We found a previous session in the local memory buffer. Would you like to resume your masterpiece or start fresh?
          </p>
        </div>

        <div className="w-full aspect-[1.6] bg-black rounded-xl border border-slate-700 overflow-hidden shadow-inner">
           <canvas ref={canvasRef} width={320} height={200} className="w-full h-full object-contain image-pixelated" />
        </div>

        <div className="flex gap-3 w-full mt-4">
          <button 
            onClick={onDiscard}
            className="flex-1 py-3 px-6 rounded-xl bg-slate-800 text-slate-400 font-bold hover:bg-slate-700 transition-colors text-sm"
          >
            DISCARD
          </button>
          <button 
            onClick={onRecover}
            className="flex-1 py-3 px-6 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-500 shadow-lg shadow-blue-500/20 transition-all text-sm"
          >
            RECOVER
          </button>
        </div>
      </div>
    </div>
  );
};

export default RecoveryModal;
