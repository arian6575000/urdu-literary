import { Directory, File, Paths } from 'expo-file-system';
import type { CardDesign } from '../features/card/types';
import { addVersion, parseVersions, type Version } from '../features/card/versions';

const fileFor = (id: string) => {
  const dir = new Directory(Paths.document, 'cards');
  if (!dir.exists) dir.create({ intermediates: true });
  return new File(dir, `versions-${id.replace(/[^a-zA-Z0-9_-]/g, '')}.json`);
};
export async function readVersions(id: string): Promise<Version[]> {
  try { const f = fileFor(id); return f.exists ? parseVersions(await f.text()) : []; } catch { return []; }
}
/** Called after every successful save; a failure here must never make the save itself fail. */
export async function recordVersion(id: string, d: CardDesign): Promise<void> {
  try { const next = addVersion(await readVersions(id), d, Date.now()); const f = fileFor(id); if (f.exists) f.delete(); f.create(); await f.write(JSON.stringify(next)); } catch { /* ignore */ }
}
export function clearVersions(id: string): void { try { const f = fileFor(id); if (f.exists) f.delete(); } catch { /* ignore */ } }
