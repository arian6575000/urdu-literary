// Autosave drafts (Phase 8b): while editing, the design is copied to a draft file every couple of seconds so a crash, a killed app or
// a dead battery never loses work. The real save (and the "discard?" prompt) stay untouched; the draft is only OFFERED back on the next open.
import type { CardDesign } from './types';
import { sanitizeDesign } from './templates';

export const DRAFT_DELAY = 2000;
export const DRAFT_TXT = { ask: 'اس کارڈ کی بغیر محفوظ شدہ تبدیلیاں ملی ہیں۔ بحال کریں؟', restore: 'بحال کریں', drop: 'نہیں' };

/** Read a draft file's text defensively: broken or foreign data is simply "no draft". */
export function parseDraft(raw: string | null | undefined): CardDesign | null {
  if (!raw) return null;
  try { return sanitizeDesign(JSON.parse(raw)); } catch { return null; }
}
/** A draft is worth offering only when it really differs from what the editor would open with. */
export const offerDraft = (base: CardDesign, draft: CardDesign | null): boolean => !!draft && JSON.stringify(draft) !== JSON.stringify(base);
