import { C64Color, ToolType } from './types';

// Official C64 Palette (Pepto)
export const C64_PALETTE: C64Color[] = [
  { id: 0, name: 'Black', hex: '#000000' },
  { id: 1, name: 'White', hex: '#FFFFFF' },
  { id: 2, name: 'Red', hex: '#880000' },
  { id: 3, name: 'Cyan', hex: '#AAFFEE' },
  { id: 4, name: 'Violet', hex: '#CC44CC' },
  { id: 5, name: 'Green', hex: '#00CC55' },
  { id: 6, name: 'Blue', hex: '#0000AA' },
  { id: 7, name: 'Yellow', hex: '#EEEE77' },
  { id: 8, name: 'Orange', hex: '#DD8855' },
  { id: 9, name: 'Brown', hex: '#664400' },
  { id: 10, name: 'Light Red', hex: '#FF7777' },
  { id: 11, name: 'Dark Grey', hex: '#333333' },
  { id: 12, name: 'Grey', hex: '#777777' },
  { id: 13, name: 'Light Green', hex: '#AAFF66' },
  { id: 14, name: 'Light Blue', hex: '#0088FF' },
  { id: 15, name: 'Light Grey', hex: '#BBBBBB' },
];

export const EDITOR_WIDTH = 160;
export const EDITOR_HEIGHT = 200;
export const INITIAL_ZOOM = 2;

export const TOOL_ICONS: Record<ToolType, string> = {
  [ToolType.PENCIL]: '✏️',
  [ToolType.BRUSH]: '🖌️',
  [ToolType.ERASER]: '🧹',
  [ToolType.FILL]: '🪣',
  [ToolType.EYEDROPPER]: '🧪',
  [ToolType.PAN]: '✋',
};
