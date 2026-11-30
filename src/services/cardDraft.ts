import { Directory, File, Paths } from 'expo-file-system';
import type { CardDesign } from '../features/card/types';
import { parseDraft } from '../features/card/draft';

const fileFor = (writingId: string) => {
  const dir = new Directory(Paths.document, 'cards');
  if (!dir.exists) dir.create({ intermediates: true });
  return new File(dir, `draft-${writingId.replace(/[^a-zA-Z0-9_-]/g, '')}.json`);
};
export async function writeCardDraft(writingId: string, d: CardDesign): Promise<void> {
  try { const f = fileFor(writingId); if (f.exists) f.delete(); f.create(); await f.write(JSON.stringify(d)); } catch { /* a failed autosave must never disturb editing */ }
}
export async function readCardDraft(writingId: string): Promise<CardDesign | null> {
  try { const f = fileFor(writingId); return f.exists ? parseDraft(await f.text()) : null; } catch { return null; }
}
export function clearCardDraft(writingId: string): void { try { const f = fileFor(writingId); if (f.exists) f.delete(); } catch { /* ignore */ } }
