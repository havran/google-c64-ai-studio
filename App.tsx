import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ToolType, EditorState } from './types';
import { EDITOR_WIDTH, EDITOR_HEIGHT, C64_PALETTE, INITIAL_ZOOM } from './constants';
import Toolbar from './components/Toolbar';
import Palette from './components/Palette';
import AiPanel from './components/AiPanel';
import { processImageToC64, floodFill } from './utils/imageProcessing';
import { exportToKoala, importFromKoala, exportExecutable, downloadFile } from './utils/c64Exporter';

const App: React.FC = () => {
  // Editor State
  const [pixels, setPixels] = useState<Uint8Array>(new Uint8Array(EDITOR_WIDTH * EDITOR_HEIGHT).fill(0));
  const [history, setHistory] = useState<Uint8Array[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  
  // UI State
  const [activeTool, setActiveTool] = useState<ToolType>(ToolType.PENCIL);
  const [activeColor, setActiveColor] = useState<number>(1); // White default
  const [brushSize, setBrushSize] = useState<number>(1);
  const [zoom, setZoom] = useState<number>(INITIAL_ZOOM);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [lastPos, setLastPos] = useState<{x: number, y: number} | null>(null);

  // Refs
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // --- History Management ---
  const pushHistory = useCallback((newPixels: Uint8Array) => {
    const newHistory = history.slice(0, historyIndex + 1);
    // Limit history stack to 20
    if (newHistory.length > 20) newHistory.shift();
    newHistory.push(newPixels);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
    setPixels(newPixels);
  }, [history, historyIndex]);

  const undo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      setPixels(history[historyIndex - 1]);
    }
  };

  const redo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      setPixels(history[historyIndex + 1]);
    }
  };

  // --- File IO ---
  const handleSave = () => {
    // Saves raw Koala format (standard for editors)
    const prgData = exportToKoala(pixels);
    downloadFile(prgData, 'c64_image.koa.prg');
  };

  const handleExportExe = () => {
    // Saves executable PRG (standard for running)
    const exeData = exportExecutable(pixels);
    downloadFile(exeData, 'c64_image_run.prg');
  };

  const handleLoad = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const buffer = event.target?.result as ArrayBuffer;
            if (buffer) {
                const data = new Uint8Array(buffer);
                const newPixels = importFromKoala(data);
                pushHistory(newPixels);
            }
        } catch (err) {
            console.error("Failed to load file", err);
            alert("Error loading file. Ensure it is a valid .prg (Koala) format.");
        }
    };
    reader.readAsArrayBuffer(file);
    // Reset input to allow reloading same file
    e.target.value = '';
  };

  // --- Canvas Rendering ---
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // IMPORTANT: C64 Multicolor pixels are wide (2:1 ratio).
    // Logic Grid: 160x200.
    // Display Canvas: 320x200 (then scaled by CSS/Zoom).
    // We draw each logical pixel as a 2x1 rectangle.
    
    // Clear
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Pixels
    // Optimizing this loop is good, but for 160x200 (32k pixels), it's fine in JS.
    for (let y = 0; y < EDITOR_HEIGHT; y++) {
      for (let x = 0; x < EDITOR_WIDTH; x++) {
        const colorIndex = pixels[y * EDITOR_WIDTH + x];
        if (colorIndex !== 0) { // Optimize: assume background is cleared to black (index 0)
           ctx.fillStyle = C64_PALETTE[colorIndex].hex;
           ctx.fillRect(x * 2, y, 2, 1);
        }
      }
    }
  }, [pixels]);

  // --- Drawing Logic ---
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

    // Calculate local coordinate relative to the zoomed/panned canvas
    // The canvas is styled with width/height by CSS, but internal resolution is 320x200.
    // However, the rect gives the visual size.
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    // Convert to Logical Grid (160x200)
    // Since canvas is 320x200, we divide X by 2.
    const logicX = Math.floor(x / 2);
    const logicY = Math.floor(y);

    return { x: logicX, y: logicY };
  };

  const drawLine = (x0: number, y0: number, x1: number, y1: number, newPixels: Uint8Array) => {
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = (x0 < x1) ? 1 : -1;
    const sy = (y0 < y1) ? 1 : -1;
    let err = dx - dy;

    while(true) {
      // Draw Brush
      if (brushSize === 1) {
         if (x0 >= 0 && x0 < EDITOR_WIDTH && y0 >= 0 && y0 < EDITOR_HEIGHT) {
            newPixels[y0 * EDITOR_WIDTH + x0] = activeTool === ToolType.ERASER ? 0 : activeColor;
         }
      } else {
         // Simple circle/square brush
         const half = Math.floor(brushSize / 2);
         for(let by = -half; by <= half; by++) {
            for(let bx = -half; bx <= half; bx++) {
               const px = x0 + bx;
               const py = y0 + by;
               if (px >= 0 && px < EDITOR_WIDTH && py >= 0 && py < EDITOR_HEIGHT) {
                  newPixels[py * EDITOR_WIDTH + px] = activeTool === ToolType.ERASER ? 0 : activeColor;
               }
            }
         }
      }

      if ((x0 === x1) && (y0 === y1)) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (activeTool === ToolType.PAN) {
      setIsDragging(true);
      return;
    }
    
    setIsDragging(true);
    const coords = getCoordinates(e);
    if (!coords) return;

    const { x, y } = coords;
    setLastPos({ x, y });

    // Handle Tools that execute on click immediately
    if (activeTool === ToolType.FILL) {
      const newPixels = floodFill(pixels, EDITOR_WIDTH, EDITOR_HEIGHT, x, y, activeColor);
      pushHistory(newPixels);
      setIsDragging(false); // Stop dragging immediately for fill
    } else if (activeTool === ToolType.EYEDROPPER) {
      if (x >= 0 && x < EDITOR_WIDTH && y >= 0 && y < EDITOR_HEIGHT) {
        setActiveColor(pixels[y * EDITOR_WIDTH + x]);
        setActiveTool(ToolType.PENCIL); // Switch back to pencil after pick
      }
      setIsDragging(false);
    } else {
      const newPixels = new Uint8Array(pixels);
      drawLine(x, y, x, y, newPixels);
      setPixels(newPixels); // Visual update only, no history yet
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;

    if (activeTool === ToolType.PAN) {
       setPan(prev => ({
         x: prev.x + e.movementX,
         y: prev.y + e.movementY
       }));
       return;
    }

    const coords = getCoordinates(e);
    if (!coords || !lastPos) return;
    const { x, y } = coords;

    if (x === lastPos.x && y === lastPos.y) return;

    if (activeTool === ToolType.PENCIL || activeTool === ToolType.BRUSH || activeTool === ToolType.ERASER) {
       const newPixels = new Uint8Array(pixels);
       drawLine(lastPos.x, lastPos.y, x, y, newPixels);
       setPixels(newPixels);
       setLastPos({ x, y });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setLastPos(null);
    if (activeTool !== ToolType.FILL && activeTool !== ToolType.EYEDROPPER && activeTool !== ToolType.PAN) {
        pushHistory(pixels);
    }
  };

  // --- AI Integration ---
  const handleImageGenerated = (imageUrl: string) => {
    const img = new Image();
    img.onload = () => {
      const newPixels = processImageToC64(img);
      pushHistory(newPixels);
    };
    img.src = imageUrl;
  };

  // --- Keyboard Shortcuts ---
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [historyIndex, history]);

  // Initial history push
  useEffect(() => {
    if (history.length === 0) {
      pushHistory(pixels);
    }
  }, []);

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey) {
      e.preventDefault(); // Prevent browser zoom
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      setZoom(z => Math.min(Math.max(z * delta, 0.5), 10));
    }
  };

  return (
    <div className="flex h-full w-full bg-[#1a1a1a] select-none">
      {/* Toolbar */}
      <Toolbar 
        activeTool={activeTool} 
        onToolSelect={setActiveTool} 
        onUndo={undo}
        onRedo={redo}
        onSave={handleSave}
        onExportExe={handleExportExe}
        onLoad={handleLoad}
        canUndo={historyIndex > 0}
        canRedo={historyIndex < history.length - 1}
        brushSize={brushSize}
        setBrushSize={setBrushSize}
      />

      {/* Canvas Area */}
      <div 
        className="flex-1 relative overflow-hidden canvas-grid-bg flex items-center justify-center"
        ref={containerRef}
        onWheel={handleWheel}
      >
        <div 
          className="shadow-2xl border-4 border-[#333]"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'center',
            width: '640px', // Display width (2x logical width * 2 for base scale)
            height: '400px', // Display height (2x logical height)
          }}
        >
           <canvas
             ref={canvasRef}
             width={320} // Physical canvas pixels (double-wide simulated)
             height={200}
             className="w-full h-full image-pixelated cursor-crosshair bg-black"
             onMouseDown={handleMouseDown}
             onMouseMove={handleMouseMove}
             onMouseUp={handleMouseUp}
             onMouseLeave={handleMouseUp}
             style={{ imageRendering: 'pixelated' }}
           />
        </div>

        {/* Overlay Info */}
        <div className="absolute top-2 left-2 bg-black/50 text-[#555] text-[10px] p-1 font-mono pointer-events-none">
          ZOOM: {Math.round(zoom * 100)}%
        </div>
        
        {/* AI Panel */}
        <AiPanel onImageGenerated={handleImageGenerated} />
      </div>

      {/* Palette */}
      <Palette activeColor={activeColor} onColorSelect={setActiveColor} />
    </div>
  );
};

export default App;