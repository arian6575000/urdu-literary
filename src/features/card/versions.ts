// Version history (Phase 8c): every explicit save keeps a snapshot, so any earlier look can be brought back. Pure logic, unit-tested.
import type { CardDesign } from './types';
import { sanitizeDesign } from './templates';

export interface Version { at: number; design: CardDesign }
export const MAX_VERSIONS = 12;
export const VT = { title: 'پرانے ورژن', empty: 'ابھی کوئی ورژن محفوظ نہیں۔ ہر بار «محفوظ» دبانے پر ایک ورژن بنتا ہے۔', restore: 'اس ورژن پر جائیں', ask: 'ڈیزائن اس ورژن پر چلا جائے گا۔ واپس (undo) سے موجودہ حالت لوٹ سکتی ہے۔ جاری رکھیں؟', done: 'ورژن بحال ہو گیا', now: 'ابھی', m: 'منٹ پہلے', h: 'گھنٹے پہلے', d: 'دن پہلے' };

/** Newest first. An unchanged save adds nothing; the list never grows past `max`. */
export function addVersion(list: Version[], design: CardDesign, at: number, max = MAX_VERSIONS): Version[] {
  if (list.length && JSON.stringify(list[0].design) === JSON.stringify(design)) return list;
  return [{ at, design }, ...list].slice(0, max);
}
/** Defensive load: damaged entries are dropped, order is normalised to newest first. */
export function parseVersions(raw: string | null | undefined): Version[] {
  if (!raw) return [];
  try {
    const a = JSON.parse(raw); if (!Array.isArray(a)) return [];
    const out: Version[] = [];
    for (const v of a) { const d = v && typeof v.at === 'number' && Number.isFinite(v.at) ? sanitizeDesign(v.design) : null; if (d) out.push({ at: v.at, design: d }); }
    return out.sort((x, y) => y.at - x.at).slice(0, MAX_VERSIONS);
  } catch { return []; }
}
/** Relative age as [count, unit] — the UI turns it into Urdu. unit 'now' has no count. */
export function ageOf(at: number, now: number): { n: number; unit: 'now' | 'm' | 'h' | 'd' } {
  const s = Math.max(0, (now - at) / 1000);
  if (s < 60) return { n: 0, unit: 'now' };
  if (s < 3600) return { n: Math.floor(s / 60), unit: 'm' };
  if (s < 86400) return { n: Math.floor(s / 3600), unit: 'h' };
  return { n: Math.floor(s / 86400), unit: 'd' };
}
