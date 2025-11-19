export enum ToolType {
  PENCIL = 'PENCIL',
  BRUSH = 'BRUSH',
  ERASER = 'ERASER',
  FILL = 'FILL',
  EYEDROPPER = 'EYEDROPPER',
  PAN = 'PAN'
}

export interface C64Color {
  id: number;
  name: string;
  hex: string;
}

export interface EditorState {
  width: number;
  height: number;
  pixels: Uint8Array; // Stores color indices (0-15)
}

export interface Point {
  x: number;
  y: number;
}

export interface HistoryState {
  pixels: Uint8Array;
}
