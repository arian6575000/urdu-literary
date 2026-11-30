import * as MediaLibrary from 'expo-media-library/legacy';
import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { captureRef } from 'react-native-view-shot';
import { logExport } from '../database/repositories/settings';
import { shareImageFile } from './exporter';
import { exportPixels, type Ratio } from '../features/card/types';
import { pdfPageHtml, pdfPageSize, pdfPixels } from '../features/card/pdfPage';
import * as Print from 'expo-print';

export type ImageFormat = 'png' | 'jpg' | 'pdf';

/** Capture the (unscaled, off-screen) export canvas at full resolution: 1080 px wide, height from the ratio. */
export async function captureCard(ref: Parameters<typeof captureRef>[0], ratio: Ratio, fmt: ImageFormat): Promise<string> {
  const { w, h } = fmt === 'pdf' ? pdfPixels(ratio) : exportPixels(ratio);
  return captureRef(ref, { format: fmt === 'png' ? 'png' : 'jpg', quality: fmt === 'pdf' ? 0.92 : 1, width: w, height: h, result: 'tmpfile' });
}
export const shareCardImage = (uri: string, fmt: ImageFormat) => (fmt === 'pdf' ? shareImageFile(uri, 'application/pdf') : shareImageFile(uri, fmt === 'png' ? 'image/png' : 'image/jpeg'));

/** Wrap a captured card image (jpg) in a one-page PDF; A4 cards give a real A4 sheet ready to print. Returns the pdf uri. */
export async function cardImageToPdf(imageUri: string, ratio: Ratio): Promise<string> {
  const b64 = await new File(imageUri).base64();
  const size = pdfPageSize(ratio);
  const r = await Print.printToFileAsync({ html: pdfPageHtml(`data:image/jpeg;base64,${b64}`, size), width: size.width, height: size.height });
  return r.uri;
}

/** Returns true when saved. Asks for "add photos only" permission the first time. */
export async function saveCardToGallery(uri: string): Promise<'ok' | 'denied'> {
  const perm = await MediaLibrary.requestPermissionsAsync(true);
  if (!perm.granted) return 'denied';
  await MediaLibrary.saveToLibraryAsync(uri);
  await logExport([], 'gallery');
  return 'ok';
}

/** Let the user choose a photo; copy it into app storage so the saved design keeps working later. Returns the stored uri or null if cancelled. */
export async function pickCardImage(): Promise<string | null> {
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85, allowsEditing: false, exif: false });
  if (r.canceled || !r.assets?.[0]) return null;
  const src = new File(r.assets[0].uri);
  const dir = new Directory(Paths.document, 'cards');
  if (!dir.exists) dir.create({ intermediates: true });
  const ext = (r.assets[0].uri.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 4) || 'jpg';
  const dest = new File(dir, `img-${Date.now().toString(36)}.${ext}`);
  src.copy(dest);
  return dest.uri;
}
