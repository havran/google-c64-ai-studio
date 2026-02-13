
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ToolType, EditorState } from './types';
import { EDITOR_WIDTH, EDITOR_HEIGHT, C64_PALETTE, INITIAL_ZOOM } from './constants';
import Toolbar from './components/Toolbar';
import Palette from './components/Palette';
import AiPanel from './components/AiPanel';
import RecoveryModal from './components/RecoveryModal';
import { processImageToC64, floodFill, clampToC64Constraints } from './utils/imageProcessing';
import { exportToKoala, importFromKoala, exportExecutable, downloadFile } from './utils/c64Exporter';

const AUTOSAVE_KEY = 'c64_pixel_studio_autosave';

const App: React.FC = () => {
  // Editor State
  const [pixels, setPixels] = useState<Uint8Array>(new Uint8Array(EDITOR_WIDTH * EDITOR_HEIGHT).fill(0));
  const [history, setHistory] = useState<Uint8Array[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  
  // UI State
  const [activeTool, setActiveTool] = useState<ToolType>(ToolType.PENCIL);
  const [activeColor, setActiveColor] = useState<number>(1);
  const [brushSize, setBrushSize] = useState<number>(1);
  const [zoom, setZoom] = useState<number>(INITIAL_ZOOM);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [showGrid, setShowGrid] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [lastPos, setLastPos] = useState<{x: number, y: number} | null>(null);
  const [recoveryData, setRecoveryData] = useState<Uint8Array | null>(null);

  // Refs
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // --- Browser Zoom Prevention & Zoom-to-Cursor ---
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey) {
        e.preventDefault(); // Stop browser from zooming the whole page
        
        const zoomSpeed = 0.15;
        const delta = -Math.sign(e.deltaY) * zoomSpeed;
        const newZoom = Math.min(Math.max(zoom * (1 + delta), 0.2), 30);
        
        // Calculate zoom to cursor
        const rect = container.getBoundingClientRect();
        const mouseX = e.clientX - rect.left - rect.width / 2;
        const mouseY = e.clientY - rect.top - rect.height / 2;

        const zoomRatio = newZoom / zoom;
        
        setPan(prevPan => ({
          x: mouseX - (mouseX - prevPan.x) * zoomRatio,
          y: mouseY - (mouseY - prevPan.y) * zoomRatio
        }));
        
        setZoom(newZoom);
      }
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, [zoom]);

  // --- Autosave ---
  useEffect(() => {
    const saved = localStorage.getItem(AUTOSAVE_KEY);
    if (saved) {
      try {
        const arr = Uint8Array.from(atob(saved), c => c.charCodeAt(0));
        if (arr.length === EDITOR_WIDTH * EDITOR_HEIGHT) {
           setRecoveryData(arr);
        }
      } catch (e) {
        console.error("Failed to parse autosave", e);
      }
    }
  }, []);

  const saveToStorage = (data: Uint8Array) => {
    const base64 = btoa(String.fromCharCode(...data));
    localStorage.setItem(AUTOSAVE_KEY, base64);
  };

  // --- History Management ---
  const pushHistory = useCallback((newPixels: Uint8Array) => {
    const clamped = clampToC64Constraints(newPixels);
    const newHistory = history.slice(0, historyIndex + 1);
    if (newHistory.length > 30) newHistory.shift();
    newHistory.push(clamped);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
    setPixels(clamped);
    saveToStorage(clamped);
  }, [history, historyIndex]);

  const undo = () => {
    if (historyIndex > 0) {
      const prev = history[historyIndex - 1];
      setHistoryIndex(historyIndex - 1);
      setPixels(prev);
      saveToStorage(prev);
    }
  };

  const redo = () => {
    if (historyIndex < history.length - 1) {
      const next = history[historyIndex + 1];
      setHistoryIndex(historyIndex + 1);
      setPixels(next);
      saveToStorage(next);
    }
  };

  // --- Canvas Rendering ---
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    ctx.fillStyle = C64_PALETTE[0].hex;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let y = 0; y < EDITOR_HEIGHT; y++) {
      for (let x = 0; x < EDITOR_WIDTH; x++) {
        const colorIndex = pixels[y * EDITOR_WIDTH + x];
        if (colorIndex !== 0) {
           ctx.fillStyle = C64_PALETTE[colorIndex].hex;
           ctx.fillRect(x * 2, y, 2, 1);
        }
      }
    }
  }, [pixels]);

  // --- Event Handlers ---
  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = Math.floor((clientX - rect.left) * scaleX / 2);
    const y = Math.floor((clientY - rect.top) * scaleY);
    return { x, y };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    // Pan mode if Ctrl is held or tool is Pan
    if (activeTool === ToolType.PAN || e.ctrlKey) {
      setIsDragging(true);
      return;
    }
    
    const coords = getCoordinates(e);
    if (!coords) return;
    setIsDragging(true);
    setLastPos(coords);

    if (activeTool === ToolType.FILL) {
      const filled = floodFill(pixels, EDITOR_WIDTH, EDITOR_HEIGHT, coords.x, coords.y, activeColor);
      pushHistory(filled);
      setIsDragging(false);
    } else if (activeTool === ToolType.EYEDROPPER) {
      if (coords.x >= 0 && coords.x < EDITOR_WIDTH && coords.y >= 0 && coords.y < EDITOR_HEIGHT) {
        setActiveColor(pixels[coords.y * EDITOR_WIDTH + coords.x]);
        setActiveTool(ToolType.PENCIL);
      }
      setIsDragging(false);
    } else {
      const newPixels = new Uint8Array(pixels);
      newPixels[coords.y * EDITOR_WIDTH + coords.x] = activeTool === ToolType.ERASER ? 0 : activeColor;
      setPixels(newPixels);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    
    // Pan logic
    if (activeTool === ToolType.PAN || e.ctrlKey) {
       setPan(prev => ({ x: prev.x + e.movementX, y: prev.y + e.movementY }));
       return;
    }

    const coords = getCoordinates(e);
    if (!coords || !lastPos) return;
    if (coords.x === lastPos.x && coords.y === lastPos.y) return;

    if ([ToolType.PENCIL, ToolType.BRUSH, ToolType.ERASER].includes(activeTool)) {
       const newPixels = new Uint8Array(pixels);
       const val = activeTool === ToolType.ERASER ? 0 : activeColor;
       newPixels[coords.y * EDITOR_WIDTH + coords.x] = val;
       setPixels(newPixels);
       setLastPos(coords);
    }
  };

  const handleMouseUp = () => {
    if (isDragging && ![ToolType.PAN, ToolType.EYEDROPPER, ToolType.FILL].includes(activeTool) && lastPos !== null) {
      pushHistory(pixels);
    }
    setIsDragging(false);
    setLastPos(null);
  };

  const recoverAutosave = () => {
    if (recoveryData) {
      pushHistory(recoveryData);
      setRecoveryData(null);
    }
  };

  const discardAutosave = () => {
    localStorage.removeItem(AUTOSAVE_KEY);
    setRecoveryData(null);
    if (history.length === 0) pushHistory(pixels);
  };

  useEffect(() => {
    if (!recoveryData && history.length === 0) pushHistory(pixels);
  }, [recoveryData]);

  return (
    <div className="flex h-full w-full bg-[#1a1a1a] select-none">
      {recoveryData && (
        <RecoveryModal 
          savedData={recoveryData} 
          onRecover={recoverAutosave} 
          onDiscard={discardAutosave} 
        />
      )}

      <Toolbar 
        activeTool={activeTool} onToolSelect={setActiveTool} 
        onUndo={undo} onRedo={redo} onSave={() => downloadFile(exportToKoala(pixels), 'image.koa')}
        onExportExe={() => downloadFile(exportExecutable(pixels), 'run.prg')}
        onLoad={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            const r = new FileReader();
            r.onload = (ev) => pushHistory(importFromKoala(new Uint8Array(ev.target?.result as ArrayBuffer)));
            r.readAsArrayBuffer(file);
          }
        }}
        canUndo={historyIndex > 0} canRedo={historyIndex < history.length - 1}
        brushSize={brushSize} setBrushSize={setBrushSize}
        showGrid={showGrid} onToggleGrid={() => setShowGrid(!showGrid)}
        onZoomIn={() => setZoom(z => z * 1.25)} onZoomOut={() => setZoom(z => z / 1.25)}
      />

      <div 
        ref={containerRef}
        className="flex-1 relative overflow-hidden canvas-grid-bg flex items-center justify-center cursor-default"
      >
        <div 
          className="relative transition-transform duration-75 ease-out"
          style={{ 
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, 
            width: '640px', 
            height: '400px',
            transformOrigin: 'center'
          }}
        >
           <canvas
             ref={canvasRef} width={320} height={200}
             className="w-full h-full cursor-crosshair bg-black ring-1 ring-white/10 shadow-2xl"
             style={{ imageRendering: 'pixelated' }}
             onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}
           />
           
           {/* Boundary guide */}
           <div className="absolute inset-0 pointer-events-none border border-white/5 shadow-[0_0_0_1px_rgba(0,0,0,0.3)]" />

           {showGrid && zoom > 1.5 && (
             <div className="absolute inset-0 pointer-events-none"
               style={{
                 backgroundImage: `
                   linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px),
                   linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px),
                   linear-gradient(to right, rgba(255,255,255,0.2) 1px, transparent 1px),
                   linear-gradient(to bottom, rgba(255,255,255,0.2) 1px, transparent 1px)
                 `,
                 backgroundSize: `4px 2px, 4px 2px, 16px 16px, 16px 16px`
               }}
             />
           )}
        </div>

        {/* Overlay HUD */}
        <div className="absolute top-4 left-4 flex flex-col gap-1 pointer-events-none">
          <div className="bg-black/60 backdrop-blur-md text-blue-400 text-[10px] px-2 py-1 rounded font-bold border border-white/5 uppercase font-mono">
            C64 MODE: 160x200 MC
          </div>
          <div className="bg-black/60 backdrop-blur-md text-slate-400 text-[9px] px-2 py-1 rounded border border-white/5 uppercase font-mono">
            ZOOM: {Math.round(zoom * 100)}%
          </div>
        </div>
        
        <AiPanel onImageGenerated={(url) => {
          const img = new Image();
          img.onload = () => pushHistory(processImageToC64(img));
          img.src = url;
        }} />
      </div>

      <Palette activeColor={activeColor} onColorSelect={setActiveColor} />
    </div>
  );
};

export default App;
