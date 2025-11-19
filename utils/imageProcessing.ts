import { C64_PALETTE, EDITOR_WIDTH, EDITOR_HEIGHT } from '../constants';

// Helper to convert hex to rgb
const hexToRgb = (hex: string) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return { r, g, b };
};

// Pre-calculate palette RGBs for performance
const PALETTE_RGBS = C64_PALETTE.map(c => hexToRgb(c.hex));

// Find nearest color index using Euclidean distance
export const findNearestColorIndex = (r: number, g: number, b: number): number => {
  let minDistance = Infinity;
  let nearestIndex = 0;

  for (let i = 0; i < PALETTE_RGBS.length; i++) {
    const color = PALETTE_RGBS[i];
    // Simple Euclidean distance. Could upgrade to DeltaE for better perception, 
    // but Euclidean is fast and retro-authentic enough.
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

export const processImageToC64 = (
  imageElement: HTMLImageElement
): Uint8Array => {
  const canvas = document.createElement('canvas');
  canvas.width = EDITOR_WIDTH;
  canvas.height = EDITOR_HEIGHT;
  const ctx = canvas.getContext('2d');
  
  if (!ctx) throw new Error('Could not get context');

  // Draw and resize image to 160x200
  ctx.drawImage(imageElement, 0, 0, EDITOR_WIDTH, EDITOR_HEIGHT);
  
  const imageData = ctx.getImageData(0, 0, EDITOR_WIDTH, EDITOR_HEIGHT);
  const pixels = new Uint8Array(EDITOR_WIDTH * EDITOR_HEIGHT);

  for (let i = 0; i < pixels.length; i++) {
    const offset = i * 4;
    const r = imageData.data[offset];
    const g = imageData.data[offset + 1];
    const b = imageData.data[offset + 2];
    // alpha is ignored, assumed opaque
    
    pixels[i] = findNearestColorIndex(r, g, b);
  }

  return pixels;
};

export const floodFill = (
  pixels: Uint8Array,
  width: number,
  height: number,
  startX: number,
  startY: number,
  fillColor: number
): Uint8Array => {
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

    stack.push([x + 1, y]);
    stack.push([x - 1, y]);
    stack.push([x, y + 1]);
    stack.push([x, y - 1]);
  }

  return newPixels;
};
