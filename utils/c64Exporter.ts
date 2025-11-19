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

export const importFromKoala = (data: Uint8Array): Uint8Array => {
  let offset = 0;
  // Koala format usually 10003 bytes (with load address) or 10001 bytes (raw)
  if (data.length >= 10003) {
    offset = 2; // Skip load address ($00 $60)
  } else if (data.length === 10001) {
    offset = 0;
  } else {
    throw new Error(`Invalid Koala file size: ${data.length} bytes (expected ~10003)`);
  }

  // Memory Map
  const bitmap = data.slice(offset, offset + 8000);
  const screenRam = data.slice(offset + 8000, offset + 9000);
  const colorRam = data.slice(offset + 9000, offset + 10000);
  const bgColor = data[offset + 10000] & 0x0F;

  const pixels = new Uint8Array(EDITOR_WIDTH * EDITOR_HEIGHT);

  // Koala bitmap is arranged in 40x25 blocks of 8x8 pixels (where each pixel is 2 bits)
  // Total blocks = 1000
  for (let blockIdx = 0; blockIdx < 1000; blockIdx++) {
    const bx = blockIdx % 40;
    const by = Math.floor(blockIdx / 40);

    // Get Attributes
    const screenByte = screenRam[blockIdx];
    const colorByte = colorRam[blockIdx];

    // Multicolor Bit Pairs:
    // 00 = Background Color
    // 01 = Screen RAM High Nibble
    // 10 = Screen RAM Low Nibble
    // 11 = Color RAM Low Nibble
    const c00 = bgColor;
    const c01 = (screenByte >> 4) & 0x0F;
    const c10 = screenByte & 0x0F;
    const c11 = colorByte & 0x0F;

    // Process 8 rows of the block
    for (let y = 0; y < 8; y++) {
      const bitmapByte = bitmap[blockIdx * 8 + y];
      
      // Process 4 double-pixels per byte
      for (let x = 0; x < 4; x++) {
        // Extract 2-bit pattern. MSB is left-most pixel.
        // x=0 -> shift 6, x=1 -> shift 4, etc.
        const shift = (3 - x) * 2;
        const pattern = (bitmapByte >> shift) & 0x03;
        
        let colorIndex = 0;
        switch (pattern) {
            case 0: colorIndex = c00; break;
            case 1: colorIndex = c01; break;
            case 2: colorIndex = c10; break;
            case 3: colorIndex = c11; break;
        }

        const px = bx * 4 + x;
        const py = by * 8 + y;
        
        if (px < EDITOR_WIDTH && py < EDITOR_HEIGHT) {
           pixels[py * EDITOR_WIDTH + px] = colorIndex;
        }
      }
    }
  }
  
  return pixels;
};

// Creates a self-running PRG by prepending a 6502 viewer stub to the raw Koala data
export const exportExecutable = (pixels: Uint8Array): Uint8Array => {
  // 1. Get Raw Data (Strip load address $00 $60)
  const koalaWithHeader = exportToKoala(pixels);
  const rawData = koalaWithHeader.slice(2);
  
  // 2. Define 6502 Viewer Code (Loads at $0801)
  // This stub sets up VIC-II bank 1 ($4000-$7FFF), puts Bitmap at $6000, Screen at $5C00, Color at $D800.
  // Data is appended at the next page boundary (e.g., $0900).
  
  // Basic Header: 10 SYS 2061 ($080D)
  const basicHeader = [
    0x01, 0x08,                         // Load Address $0801
    0x0B, 0x08, 0x0A, 0x00, 0x9E, 0x32, 0x30, 0x36, 0x31, 0x00, 0x00, 0x00 // BASIC Line
  ];
  
  // 6502 Code at $080D
  // We use a simple copy loop.
  // Source Address (Data start): We will calculate this. Assumed $0900.
  // Dest Addresses: Bitmap($6000), Screen($5C00), Color($D800)
  
  // Since writing a relocatable copier in JS array literals is prone to off-by-one errors, 
  // we construct a simplified sequence.
  
  // Code Constants
  const CODE_START = 0x080D;
  const DATA_START = 0x0900; // We will pad 0s until here
  
  // Viewer Assembly Opcodes:
  // SEI
  // LDA #$3B, STA $D011 (Screen On, Bitmap On)
  // LDA #$18, STA $D016 (Multicolor)
  // LDA #$78, STA $D018 (Bitmap $6000, Screen $5C00 - offset relative to bank 1)
  // LDA #$02, STA $DD00 (VIC Bank 1: $4000-$7FFF)
  // ... Copy Logic ...
  // LDA Data+10000, STA $D020, STA $D021 (Background)
  // JMP *
  
  // To avoid complex loop generation, we use a loop that copies 256 bytes X times.
  // We need to copy ~10KB.
  
  // Let's use a compact generic copier stub.
  // Zero Page usage: $FB/$FC (Src), $FD/$FE (Dst)
  
  const asmRoutine = [
     0x78,                         // SEI
     0xA9, 0x3B, 0x8D, 0x11, 0xD0, // LDA #$3B STA $D011
     0xA9, 0x18, 0x8D, 0x16, 0xD0, // LDA #$18 STA $D016
     0xA9, 0x78, 0x8D, 0x18, 0xD0, // LDA #$78 STA $D018
     0xA9, 0x02, 0x8D, 0x00, 0xDD, // LDA #$02 STA $DD00 (Bank 1)
     
     // Set BG Color (Last byte of data)
     // DATA_START + 10000 = $0900 + $2710 = $3010
     0xAD, 0x10, 0x30,             // LDA $3010 (Hardcoded Data End)
     0x8D, 0x20, 0xD0,             // STA $D020
     0x8D, 0x21, 0xD0,             // STA $D021

     // --- Copy Bitmap ($6000 <- $0900, Len $1F40) ---
     // Init Pointers
     0xA9, 0x00, 0x85, 0xFB,       // LDA #00 STA $FB (Src Lo)
     0xA9, 0x09, 0x85, 0xFC,       // LDA #09 STA $FC (Src Hi)
     0xA9, 0x00, 0x85, 0xFD,       // LDA #00 STA $FD (Dst Lo)
     0xA9, 0x60, 0x85, 0xFE,       // LDA #60 STA $FE (Dst Hi - $6000)
     
     // Copy Loop (32 pages covers 8192 bytes, enough for 8000)
     0xA2, 0x20,                   // LDX #$20 (32 pages)
     0xA0, 0x00,                   // LDY #0
     // Loop:
     0xB1, 0xFB,                   // LDA (Src), Y
     0x91, 0xFD,                   // STA (Dst), Y
     0xC8,                         // INY
     0xD0, 0xF9,                   // BNE Loop
     0xE6, 0xFC,                   // INC Src Hi
     0xE6, 0xFE,                   // INC Dst Hi
     0xCA,                         // DEX
     0xD0, 0xF2,                   // BNE Loop
     
     // --- Copy Screen ($5C00 <- $0900 + 8000 = $2840) ---
     // $0900 + $1F40 = $2840
     0xA9, 0x40, 0x85, 0xFB,       // LDA #$40 STA Src Lo
     0xA9, 0x28, 0x85, 0xFC,       // LDA #$28 STA Src Hi
     0xA9, 0x00, 0x85, 0xFD,       // LDA #00 STA Dst Lo
     0xA9, 0x5C, 0x85, 0xFE,       // LDA #$5C STA Dst Hi ($5C00)
     
     0xA2, 0x04,                   // LDX #4 (4 pages = 1024 bytes)
     0xA0, 0x00,                   // LDY #0
     // Loop2:
     0xB1, 0xFB, 0x91, 0xFD, 0xC8, 0xD0, 0xF9, 0xE6, 0xFC, 0xE6, 0xFE, 0xCA, 0xD0, 0xF2,

     // --- Copy Color ($D800 <- $0900 + 9000 = $2C28) ---
     // $0900 + $2328 = $2C28
     0xA9, 0x28, 0x85, 0xFB,       // LDA #$28 STA Src Lo
     0xA9, 0x2C, 0x85, 0xFC,       // LDA #$2C STA Src Hi
     0xA9, 0x00, 0x85, 0xFD,       // LDA #00 STA Dst Lo
     0xA9, 0xD8, 0x85, 0xFE,       // LDA #$D8 STA Dst Hi ($D800)
     
     0xA2, 0x04,                   // LDX #4
     0xA0, 0x00,                   // LDY #0
     // Loop3:
     0xB1, 0xFB, 0x91, 0xFD, 0xC8, 0xD0, 0xF9, 0xE6, 0xFC, 0xE6, 0xFE, 0xCA, 0xD0, 0xF2,
     
     // Infinite Loop
     0x4C, 0x68, 0x08              // JMP $0868 (Approx, adjust to current PC)
  ];
  
  // Fixup JMP instruction to point to itself
  // Current asm length calculation:
  // Header: 14 bytes
  // ASM body roughly 80 bytes.
  // Let's pad ASM to $0900 carefully.
  
  const totalHeaderSize = DATA_START - 0x0801; // 255 bytes total
  const output = new Uint8Array(totalHeaderSize + rawData.length);
  
  // Fill with NOPS or Zeros
  output.fill(0xEA); // NOP
  
  // Write Basic Header
  output.set(basicHeader, 0);
  
  // Write ASM Code
  // We need to fix the JMP address at the end of asmRoutine
  // The ASM starts at 0x080D (offset 12 in file). 
  // The JMP is the last 3 bytes.
  // Let's just use a relative branch "FE" (JMP *) is 4C + addr.
  // Easier: 4C [CurrentAddr] [CurrentAddrHi]
  const asmStartOffset = 12;
  output.set(asmRoutine, asmStartOffset);
  
  // Patch the infinite loop JMP address
  const jmpOffset = asmStartOffset + asmRoutine.length - 2;
  const jmpTarget = 0x080D + asmRoutine.length - 3; // Address of the JMP instruction
  output[jmpOffset] = jmpTarget & 0xFF;
  output[jmpOffset + 1] = (jmpTarget >> 8) & 0xFF;

  // Write Data at $0900 (Offset = 0x0900 - 0x0801 = 255)
  const dataOffset = DATA_START - 0x0801;
  output.set(rawData, dataOffset);
  
  return output;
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