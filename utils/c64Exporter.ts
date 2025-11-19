import { C64_PALETTE, EDITOR_WIDTH, EDITOR_HEIGHT } from '../constants';

// Helper: Hex to RGB
const hexToRgb = (hex: string) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return { r, g, b };
};

// Helper: Color Distance
const getDistance = (c1: {r:number, g:number, b:number}, c2: {r:number, g:number, b:number}) => {
    return Math.sqrt(Math.pow(c1.r - c2.r, 2) + Math.pow(c1.g - c2.g, 2) + Math.pow(c1.b - c2.b, 2));
};

export const exportToKoala = (pixels: Uint8Array): Uint8Array => {
  // 1. Determine Global Background Color
  // Heuristic: The most frequent color on the canvas is likely the background.
  const colorCounts = new Array(16).fill(0);
  for(let i=0; i<pixels.length; i++) {
      colorCounts[pixels[i]]++;
  }
  let bgColor = 0;
  let maxCount = -1;
  for(let i=0; i<16; i++) {
      if(colorCounts[i] > maxCount) {
          maxCount = colorCounts[i];
          bgColor = i;
      }
  }

  // 2. Initialize Memory Buffers
  // Standard Koala Layout:
  // Load Address: $6000 (2 bytes)
  // Bitmap Data: $6000-$7F3F (8000 bytes)
  // Screen RAM: $7F40-$8327 (1000 bytes)
  // Color RAM: $8328-$870F (1000 bytes)
  // Background Color: $8710 (1 byte)
  
  const bitmap = new Uint8Array(8000);
  const screenRam = new Uint8Array(1000);
  const colorRam = new Uint8Array(1000);

  const blocksX = EDITOR_WIDTH / 4; // 40 blocks wide
  const blocksY = EDITOR_HEIGHT / 8; // 25 blocks high

  // 3. Process each 4x8 block
  for (let by = 0; by < blocksY; by++) {
    for (let bx = 0; bx < blocksX; bx++) {
        // Identify colors used in this block
        const blockColors = new Set<number>();
        const blockPixels: number[][] = []; // [y][x]

        for(let y=0; y<8; y++) {
            const row: number[] = [];
            for(let x=0; x<4; x++) {
                const px = pixels[(by * 8 + y) * EDITOR_WIDTH + (bx * 4 + x)];
                row.push(px);
                if (px !== bgColor) {
                    blockColors.add(px);
                }
            }
            blockPixels.push(row);
        }

        // Reduce to max 3 unique colors (+ BG)
        let sortedColors = Array.from(blockColors);
        if (sortedColors.length > 3) {
            // Find 3 most frequent non-bg colors
             const localCounts = new Map<number, number>();
             for(let r of blockPixels) {
                 for(let c of r) {
                     if (c !== bgColor) {
                         localCounts.set(c, (localCounts.get(c) || 0) + 1);
                     }
                 }
             }
             // Sort desc by count
             sortedColors.sort((a, b) => (localCounts.get(b) || 0) - (localCounts.get(a) || 0));
             sortedColors = sortedColors.slice(0, 3);
        }
        
        // Map colors to C64 hardware slots
        // Slot 1 (Pattern 01): Screen RAM High Nibble
        // Slot 2 (Pattern 10): Screen RAM Low Nibble
        // Slot 3 (Pattern 11): Color RAM
        const c1 = sortedColors[0] !== undefined ? sortedColors[0] : bgColor;
        const c2 = sortedColors[1] !== undefined ? sortedColors[1] : c1;
        const c3 = sortedColors[2] !== undefined ? sortedColors[2] : c2;

        // Write Attributes
        const blockIdx = by * 40 + bx;
        screenRam[blockIdx] = (c1 << 4) | c2;
        colorRam[blockIdx] = c3 & 0x0F;

        // Generate Bitmap Byte
        for(let y=0; y<8; y++) {
            let byte = 0;
            for(let x=0; x<4; x++) {
                const color = blockPixels[y][x];
                let pattern = 0; // 00 (BG)

                if (color === bgColor) {
                    pattern = 0;
                } else if (color === c1) {
                    pattern = 1; // 01
                } else if (color === c2) {
                    pattern = 2; // 10
                } else if (color === c3) {
                    pattern = 3; // 11
                } else {
                    // Constraint enforcement: Map illegal color to nearest legal color
                    const legalColors = [bgColor, c1, c2, c3];
                    const targetRgb = hexToRgb(C64_PALETTE[color].hex);
                    
                    let minD = Infinity;
                    let bestPattern = 0;
                    
                    legalColors.forEach((vc, idx) => {
                        const dist = getDistance(targetRgb, hexToRgb(C64_PALETTE[vc].hex));
                        if (dist < minD) {
                            minD = dist;
                            bestPattern = idx;
                        }
                    });
                    pattern = bestPattern;
                }

                // Shift pattern into position
                // Pixel 0: Bits 7-6, Pixel 1: Bits 5-4...
                byte |= (pattern << ((3 - x) * 2));
            }
            bitmap[blockIdx * 8 + y] = byte;
        }
    }
  }

  // 4. Construct Binary File
  const fileData = new Uint8Array(2 + 8000 + 1000 + 1000 + 1);
  let offset = 0;

  // Header (Load Address $6000)
  fileData[offset++] = 0x00;
  fileData[offset++] = 0x60;

  // Data
  fileData.set(bitmap, offset);
  offset += 8000;

  fileData.set(screenRam, offset);
  offset += 1000;

  fileData.set(colorRam, offset);
  offset += 1000;

  fileData[offset] = bgColor & 0x0F;

  return fileData;
};

export const downloadFile = (data: Uint8Array, filename: string) => {
  const blob = new Blob([data], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
