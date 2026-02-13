
import { C64_PALETTE, EDITOR_WIDTH, EDITOR_HEIGHT } from '../constants';

const hexToRgb = (hex: string) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return { r, g, b };
};

const getDistance = (c1: {r:number, g:number, b:number}, c2: {r:number, g:number, b:number}) => {
    return Math.sqrt(Math.pow(c1.r - c2.r, 2) + Math.pow(c1.g - c2.g, 2) + Math.pow(c1.b - c2.b, 2));
};

export const exportToKoala = (pixels: Uint8Array): Uint8Array => {
  const colorCounts = new Array(16).fill(0);
  for(let i=0; i<pixels.length; i++) colorCounts[pixels[i]]++;
  let bgColor = 0;
  let maxCount = -1;
  for(let i=0; i<16; i++) {
    if(colorCounts[i] > maxCount) { maxCount = colorCounts[i]; bgColor = i; }
  }

  const bitmap = new Uint8Array(8000);
  const screenRam = new Uint8Array(1000);
  const colorRam = new Uint8Array(1000);

  const blocksX = 40;
  const blocksY = 25;

  for (let by = 0; by < blocksY; by++) {
    for (let bx = 0; bx < blocksX; bx++) {
        const blockColors = new Set<number>();
        const blockPixels: number[][] = [];
        for(let y=0; y<8; y++) {
            const row: number[] = [];
            for(let x=0; x<4; x++) {
                const px = pixels[(by * 8 + y) * EDITOR_WIDTH + (bx * 4 + x)];
                row.push(px);
                if (px !== bgColor) blockColors.add(px);
            }
            blockPixels.push(row);
        }
        let sortedColors = Array.from(blockColors);
        if (sortedColors.length > 3) {
             const localCounts = new Map<number, number>();
             for(let r of blockPixels) for(let c of r) if (c !== bgColor) localCounts.set(c, (localCounts.get(c) || 0) + 1);
             sortedColors.sort((a, b) => (localCounts.get(b) || 0) - (localCounts.get(a) || 0));
             sortedColors = sortedColors.slice(0, 3);
        }
        const c1 = sortedColors[0] !== undefined ? sortedColors[0] : bgColor;
        const c2 = sortedColors[1] !== undefined ? sortedColors[1] : c1;
        const c3 = sortedColors[2] !== undefined ? sortedColors[2] : c2;

        const blockIdx = by * 40 + bx;
        screenRam[blockIdx] = (c1 << 4) | c2;
        colorRam[blockIdx] = c3 & 0x0F;

        for(let y=0; y<8; y++) {
            let byte = 0;
            for(let x=0; x<4; x++) {
                const color = blockPixels[y][x];
                let pattern = 0;
                if (color === bgColor) pattern = 0;
                else if (color === c1) pattern = 1;
                else if (color === c2) pattern = 2;
                else if (color === c3) pattern = 3;
                else {
                    const legalColors = [bgColor, c1, c2, c3];
                    const targetRgb = hexToRgb(C64_PALETTE[color].hex);
                    let minD = Infinity;
                    let bestPattern = 0;
                    legalColors.forEach((vc, idx) => {
                        const dist = getDistance(targetRgb, hexToRgb(C64_PALETTE[vc].hex));
                        if (dist < minD) { minD = dist; bestPattern = idx; }
                    });
                    pattern = bestPattern;
                }
                byte |= (pattern << ((3 - x) * 2));
            }
            bitmap[blockIdx * 8 + y] = byte;
        }
    }
  }

  const fileData = new Uint8Array(2 + 8000 + 1000 + 1000 + 1);
  fileData[0] = 0x00; fileData[1] = 0x60;
  fileData.set(bitmap, 2);
  fileData.set(screenRam, 8002);
  fileData.set(colorRam, 9002);
  fileData[10002] = bgColor & 0x0F;
  return fileData;
};

export const importFromKoala = (data: Uint8Array): Uint8Array => {
  let offset = (data.length >= 10003) ? 2 : 0;
  const bitmap = data.slice(offset, offset + 8000);
  const screenRam = data.slice(offset + 8000, offset + 9000);
  const colorRam = data.slice(offset + 9000, offset + 10000);
  const bgColor = data[offset + 10000] & 0x0F;
  const pixels = new Uint8Array(EDITOR_WIDTH * EDITOR_HEIGHT);

  for (let blockIdx = 0; blockIdx < 1000; blockIdx++) {
    const bx = blockIdx % 40;
    const by = Math.floor(blockIdx / 40);
    const screenByte = screenRam[blockIdx];
    const colorByte = colorRam[blockIdx];
    const palette = [bgColor, (screenByte >> 4) & 0x0F, screenByte & 0x0F, colorByte & 0x0F];

    for (let y = 0; y < 8; y++) {
      const bitmapByte = bitmap[blockIdx * 8 + y];
      for (let x = 0; x < 4; x++) {
        const pattern = (bitmapByte >> ((3 - x) * 2)) & 0x03;
        pixels[(by * 8 + y) * EDITOR_WIDTH + (bx * 4 + x)] = palette[pattern];
      }
    }
  }
  return pixels;
};

export const exportExecutable = (pixels: Uint8Array): Uint8Array => {
  const rawData = exportToKoala(pixels).slice(2);
  
  // Robust 6502 Stub:
  // We use standard locations: Bitmap $6000, Screen $4400, Color $D800, VIC Bank 1 ($4000-$7FFF)
  const basicHeader = [
    0x01, 0x08, // Load Address $0801
    0x0B, 0x08, 0x0A, 0x00, 0x9E, 0x32, 0x30, 0x36, 0x31, 0x00, 0x00, 0x00 // 10 SYS 2061
  ];

  // Routine starting at $080D
  const asmCode = [
    0x78,             // SEI
    0xA9, 0x00, 0x8D, 0x20, 0xD0, // LDA #0 STA $D020 (Border black initially)
    0xA9, 0x00, 0x8D, 0x21, 0xD0, // LDA #0 STA $D021
    0xA9, 0x3B, 0x8D, 0x11, 0xD0, // LDA #$3B STA $D011 (Bitmap Mode)
    0xA9, 0x18, 0x8D, 0x16, 0xD0, // LDA #$18 STA $D016 (Multicolor)
    0xA9, 0x18, 0x8D, 0x18, 0xD0, // LDA #$18 STA $D018 (Screen $4400, Bitmap $6000)
    0xA9, 0x02, 0x8D, 0x00, 0xDD, // LDA #$02 STA $DD00 (Bank 1: $4000-$7FFF)
    
    // Copy Routine
    // Source data starts at file offset calculated later (roughly $2000 in memory)
    // Src Lo/Hi: $FB/$FC, Dst Lo/Hi: $FD/$FE
    
    // 1. Copy Bitmap (8000 bytes) -> $6000
    0xA9, 0x00, 0x85, 0xFB, 0xA9, 0x20, 0x85, 0xFC, // Src: $2000
    0xA9, 0x00, 0x85, 0xFD, 0xA9, 0x60, 0x85, 0xFE, // Dst: $6000
    0xA2, 0x20, 0xA0, 0x00, // 32 Pages
    0xB1, 0xFB, 0x91, 0xFD, 0xC8, 0xD0, 0xF9, 0xE6, 0xFC, 0xE6, 0xFE, 0xCA, 0xD0, 0xF2,
    
    // 2. Copy Screen (1000 bytes) -> $4400
    // Src: $2000 + 8000 = $3F40
    0xA9, 0x40, 0x85, 0xFB, 0xA9, 0x3F, 0x85, 0xFC,
    0xA9, 0x00, 0x85, 0xFD, 0xA9, 0x44, 0x85, 0xFE, // Dst: $4400
    0xA2, 0x04, 0xA0, 0x00, 
    0xB1, 0xFB, 0x91, 0xFD, 0xC8, 0xD0, 0xF9, 0xE6, 0xFC, 0xE6, 0xFE, 0xCA, 0xD0, 0xF2,
    
    // 3. Copy Color (1000 bytes) -> $D800
    // Src: $3F40 + 1000 = $4328
    0xA9, 0x28, 0x85, 0xFB, 0xA9, 0x43, 0x85, 0xFC,
    0xA9, 0x00, 0x85, 0xFD, 0xA9, 0xD8, 0x85, 0xFE, // Dst: $D800
    0xA2, 0x04, 0xA0, 0x00,
    0xB1, 0xFB, 0x91, 0xFD, 0xC8, 0xD0, 0xF9, 0xE6, 0xFC, 0xE6, 0xFE, 0xCA, 0xD0, 0xF2,
    
    // 4. Set BG Color
    // Src: $4328 + 1000 = $4710
    0xAD, 0x10, 0x47, 0x8D, 0x20, 0xD0, 0x8D, 0x21, 0xD0,
    
    0x4C, 0x77, 0x08 // JMP * ($0877 approx)
  ];

  const output = new Uint8Array(2 + (0x4710 - 0x0801) + 1); // Exact size to fit data
  output.fill(0x00);
  output.set(basicHeader, 0);
  output.set(asmCode, 14);
  
  // Patch JMP loop
  const pc = 0x080D + asmCode.length - 3;
  output[14 + asmCode.length - 2] = pc & 0xFF;
  output[14 + asmCode.length - 1] = (pc >> 8) & 0xFF;

  // Align raw data to $2000 (File Offset = $2000 - $0801 + 2 = $1801)
  const dataStartOffset = 0x2000 - 0x0801 + 2;
  const finalOutput = new Uint8Array(dataStartOffset + rawData.length);
  finalOutput.set(output.slice(0, dataStartOffset), 0);
  finalOutput.set(rawData, dataStartOffset);
  
  return finalOutput;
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
