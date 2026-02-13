
import { C64_PALETTE, EDITOR_WIDTH, EDITOR_HEIGHT } from '../constants';

const hexToRgb = (hex: string) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return { r, g, b };
};

const PALETTE_RGBS = C64_PALETTE.map(c => hexToRgb(c.hex));

export const findNearestColorIndex = (r: number, g: number, b: number, allowedIndices?: number[]): number => {
  let minDistance = Infinity;
  let nearestIndex = allowedIndices ? allowedIndices[0] : 0;

  const targetIndices = allowedIndices || Array.from({length: 16}, (_, i) => i);

  for (const i of targetIndices) {
    const color = PALETTE_RGBS[i];
    const dist = Math.sqrt(
      Math.pow(r - color.r, 2) +
      Math.pow(g - color.g, 2) +
      Math.pow(b - color.b, 2)
    );

    if (dist < minDistance) {
      minDistance = dist;
      nearestIndex = i;
    }
  }
  return nearestIndex;
};

/**
 * Enforces C64 Multicolor constraints: 
 * Every 4x8 block can have Color 0 (Global BG) + 3 additional unique colors.
 */
export const clampToC64Constraints = (pixels: Uint8Array): Uint8Array => {
  const newPixels = new Uint8Array(pixels);
  const blocksX = 40; // 160 / 4
  const blocksY = 25; // 200 / 8
  const bgColor = 0; // Standard C64 Color 0 is global background

  for (let by = 0; by < blocksY; by++) {
    for (let bx = 0; bx < blocksX; bx++) {
      const counts = new Map<number, number>();
      const blockIndices: number[] = [];

      // Pass 1: Count colors in this 4x8 block (excluding global BG)
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 4; x++) {
          const idx = (by * 8 + y) * EDITOR_WIDTH + (bx * 4 + x);
          blockIndices.push(idx);
          const color = pixels[idx];
          if (color !== bgColor) {
            counts.set(color, (counts.get(color) || 0) + 1);
          }
        }
      }

      // If more than 3 colors (excluding BG), keep only the top 3
      if (counts.size > 3) {
        const sorted = Array.from(counts.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(entry => entry[0]);

        const allowed = [bgColor, ...sorted];

        // Pass 2: Re-map clashing pixels to the nearest allowed color
        for (const idx of blockIndices) {
          const color = pixels[idx];
          if (!allowed.includes(color)) {
            const rgb = PALETTE_RGBS[color];
            newPixels[idx] = findNearestColorIndex(rgb.r, rgb.g, rgb.b, allowed);
          }
        }
      }
    }
  }
  return newPixels;
};

export const processImageToC64 = (imageElement: HTMLImageElement): Uint8Array => {
  const canvas = document.createElement('canvas');
  canvas.width = EDITOR_WIDTH;
  canvas.height = EDITOR_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get context');

  ctx.drawImage(imageElement, 0, 0, EDITOR_WIDTH, EDITOR_HEIGHT);
  const imageData = ctx.getImageData(0, 0, EDITOR_WIDTH, EDITOR_HEIGHT);
  const pixels = new Uint8Array(EDITOR_WIDTH * EDITOR_HEIGHT);

  for (let i = 0; i < pixels.length; i++) {
    const offset = i * 4;
    pixels[i] = findNearestColorIndex(imageData.data[offset], imageData.data[offset + 1], imageData.data[offset + 2]);
  }

  return clampToC64Constraints(pixels);
};

export const floodFill = (pixels: Uint8Array, width: number, height: number, startX: number, startY: number, fillColor: number): Uint8Array => {
  const targetColor = pixels[startY * width + startX];
  if (targetColor === fillColor) return pixels;

  const newPixels = new Uint8Array(pixels);
  const stack: [number, number][] = [[startX, startY]];

  while (stack.length > 0) {
    const [x, y] = stack.pop()!;
    const idx = y * width + x;
    if (x < 0 || x >= width || y < 0 || y >= height) continue;
    if (newPixels[idx] !== targetColor) continue;
    newPixels[idx] = fillColor;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }

  return clampToC64Constraints(newPixels);
};
