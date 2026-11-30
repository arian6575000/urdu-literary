// Text style presets (Phase 7b): one tap gives a text element a finished look. Style only: never text, size, position or runs.
import type { TextElement } from './elements';

export type TextStyleKeys = 'color' | 'bgColor' | 'padding' | 'radius' | 'shadow' | 'shadowColor' | 'shadowBlur' | 'shadowX' | 'shadowY' | 'letterSpacing' | 'lineHeight';
export type TextPresetPatch = Pick<TextElement, TextStyleKeys>;
export interface TextPreset { id: string; name: string; patch: TextPresetPatch }

const off = { shadow: false, shadowColor: 'rgba(0,0,0,0.38)', shadowBlur: 4, shadowX: 0, shadowY: 1.2 };
const plain = { bgColor: null, padding: 0, radius: 0, letterSpacing: 0, lineHeight: 2 };

export const TEXT_PRESETS: TextPreset[] = [
  { id: 'classic', name: 'کلاسک', patch: { ...plain, ...off, color: '#3B2A1A' } },
  { id: 'gold', name: 'سنہری', patch: { ...plain, color: '#D4AF37', shadow: true, shadowColor: 'rgba(60,40,0,0.55)', shadowBlur: 3, shadowX: 1, shadowY: 1.5 } },
  { id: 'glow', name: 'روشن', patch: { ...plain, color: '#FFFFFF', shadow: true, shadowColor: '#FFFFFF', shadowBlur: 14, shadowX: 0, shadowY: 0 } },
  { id: 'night', name: 'رات', patch: { ...plain, color: '#F6E7B4', shadow: true, shadowColor: '#D4AF37', shadowBlur: 12, shadowX: 0, shadowY: 0 } },
  { id: 'bold', name: 'گہرا سایہ', patch: { ...plain, color: '#FFFFFF', shadow: true, shadowColor: 'rgba(0,0,0,0.6)', shadowBlur: 0, shadowX: 2, shadowY: 2 } },
  { id: 'label', name: 'پرچی', patch: { ...off, color: '#1B1730', bgColor: '#F6E7B4', padding: 10, radius: 10, letterSpacing: 0, lineHeight: 2 } },
  { id: 'badge', name: 'تمغہ', patch: { ...off, color: '#FFFFFF', bgColor: '#C2255C', padding: 12, radius: 18, letterSpacing: 0, lineHeight: 2 } },
  { id: 'airy', name: 'کھلا کھلا', patch: { ...plain, ...off, color: '#3B2A1A', letterSpacing: 2, lineHeight: 2.4 } },
];

/** Patch that applies preset `id` to a text element, or null for an unknown id. */
export const presetPatch = (id: string): TextPresetPatch | null => { const p = TEXT_PRESETS.find((x) => x.id === id); return p ? { ...p.patch } : null; };
