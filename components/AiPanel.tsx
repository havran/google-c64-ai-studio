import React, { useState } from 'react';
import { generateC64Concept, getC64TechnicalAdvice } from '../services/geminiService';

interface AiPanelProps {
  onImageGenerated: (imageUrl: string) => void;
}

const AiPanel: React.FC<AiPanelProps> = ({ onImageGenerated }) => {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [advice, setAdvice] = useState<string>('Enter a prompt to generate a C64-style base image.');

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setError(null);
    setAdvice("Transmitting to AI core...");

    try {
      // Parallel execution for fun - get advice and image
      const [adviceText, imageUrl] = await Promise.all([
        getC64TechnicalAdvice(prompt),
        generateC64Concept(prompt)
      ]);

      setAdvice(adviceText);
      onImageGenerated(imageUrl);
    } catch (err) {
      setError("Failed to generate. Check API Key.");
      setAdvice("Transmission Failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="absolute bottom-4 left-20 right-52 bg-[#222] border border-[#444] rounded-lg p-3 shadow-2xl flex items-center gap-4 z-50">
      <div className="flex-shrink-0 text-[#AAFFEE] text-2xl">🤖</div>
      
      <div className="flex-grow flex flex-col">
        <div className="text-[10px] text-[#AAFF66] font-mono mb-1 truncate">
          {loading ? 'PROCESSING...' : `SYS.MSG: ${advice}`}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
            placeholder="Describe a scene (e.g., 'Cyberpunk skull in neon rain')"
            className="flex-grow bg-[#111] border border-[#333] text-[#e0e0e0] px-2 py-1 text-xs focus:outline-none focus:border-[#0088FF] font-mono"
          />
          <button
            onClick={handleGenerate}
            disabled={loading}
            className={`px-4 py-1 text-xs font-bold text-black uppercase transition-colors
              ${loading 
                ? 'bg-[#555] cursor-wait' 
                : 'bg-[#AAFFEE] hover:bg-white'
              }`}
          >
            {loading ? 'Gen...' : 'Generate'}
          </button>
        </div>
      </div>
      
      {error && <div className="absolute -top-8 left-0 bg-red-900 text-white text-xs px-2 py-1 rounded">{error}</div>}
    </div>
  );
};

export default AiPanel;
