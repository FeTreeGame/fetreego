import { stamps } from './stamps.js';

// Map dimensions (dynamic from stamp data)
export const MAP_PADDING = 400;
export const MAP_W = Math.max(...stamps.map(s => s.x)) + MAP_PADDING;
export const MAP_H = Math.max(...stamps.map(s => s.y)) + MAP_PADDING;
export const GRID_SPACING = 60;

// Collected stamps: Map<stampId, unixTimestamp>
const storedData = JSON.parse(localStorage.getItem('fetreego-collected') || '{}');
export const collected = new Map(
  Array.isArray(storedData)
    ? storedData.map(id => [id, 0])
    : Object.entries(storedData).map(([id, t]) => [id, t])
);

export function saveCollected() {
  localStorage.setItem('fetreego-collected', JSON.stringify(Object.fromEntries(collected)));
}

// Camera state
export const camera = {
  panX: -1500,
  panY: -1000,
  scale: 1,
};

// Interaction state
export const interaction = {
  activeStamp: null,
  isDragging: false,
};

// Feature toggles
export const toggles = {
  particles: true,
  lerp: true,
};

// Cinematic lock — blocks user input during constellation reveal
export let cinematic = { active: false };

// Focus mode — active constellation for stamp filling
export const focus = { constellation: null };

// Hash verification
export async function hashAnswer(text) {
  const normalized = text.toLowerCase().trim();
  const encoded = new TextEncoder().encode(normalized);
  const buffer = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(buffer)).map(b => b.toString(16).padStart(2, '0')).join('');
}
