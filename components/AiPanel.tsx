
import React, { useState } from 'react';
import { generateC64Concept, getC64TechnicalAdvice } from '../services/geminiService';

interface AiPanelProps {
  onImageGenerated: (imageUrl: string) => void;
}

const AiPanel: React.FC<AiPanelProps> = ({ onImageGenerated }) => {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [advice, setAdvice] = useState<string>('Ready to transform your ideas into Commodore reality.');

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setError(null);
    setAdvice("Synthesizing 8-bit dreamscape...");

    try {
      const [adviceText, imageUrl] = await Promise.all([
        getC64TechnicalAdvice(prompt),
        generateC64Concept(prompt)
      ]);

      setAdvice(adviceText);
      onImageGenerated(imageUrl);
    } catch (err) {
      setError("Mainframe connection lost. Verify API configuration.");
      setAdvice("Error in the matrix.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[600px] max-w-[90vw] z-50">
      <div className="bg-[#1e293b]/90 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-4 shadow-2xl shadow-black/40 ring-1 ring-white/5">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-1">
            <div className={`text-[10px] font-mono flex items-center gap-2 transition-all ${loading ? 'text-blue-400' : 'text-slate-400'}`}>
              <div className={`w-1.5 h-1.5 rounded-full ${loading ? 'bg-blue-400 animate-pulse' : 'bg-slate-600'}`} />
              {loading ? 'PROCESSING UNIT ACTIVE' : `SYS_LOG: ${advice}`}
            </div>
            <div className="text-[9px] text-slate-600 font-bold uppercase tracking-[0.2em]">C64 Generative Suite</div>
          </div>

          <div className="relative group">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
              placeholder="Describe your scene (e.g. 'Ocean sunset with silhouetted palm trees')"
              className="w-full bg-slate-900/50 border border-slate-700/80 text-slate-100 pl-4 pr-32 py-3 rounded-xl text-sm focus:outline-none focus:border-blue-500/50 transition-all placeholder:text-slate-600 font-sans shadow-inner"
            />
            <button
              onClick={handleGenerate}
              disabled={loading}
              className={`absolute right-1.5 top-1.5 px-5 py-1.5 rounded-lg text-xs font-bold transition-all
                ${loading 
                  ? 'bg-slate-800 text-slate-500 cursor-wait' 
                  : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-500 hover:to-indigo-500 shadow-lg shadow-blue-900/20 active:scale-95'
                }`}
            >
              {loading ? 'GEN...' : 'GENERATE'}
            </button>
          </div>
        </div>
      </div>
      
      {error && (
        <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-rose-500 text-white text-[10px] px-4 py-1.5 rounded-full font-bold shadow-lg animate-bounce">
          {error}
        </div>
      )}
    </div>
  );
};

export default AiPanel;
