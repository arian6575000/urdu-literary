// PDF export of a card (Phase 8a): one page, the card image fills it edge to edge. Pure helpers, unit-tested.
import { canvasSize, exportPixels, type Ratio } from './types';

/** Page size in PDF points (1/72 in). A4 is the real 595 x 842 sheet; other formats keep the card's own proportions at 595 pt wide. */
export function pdfPageSize(r: Ratio): { width: number; height: number } {
  if (r === 'A4') return { width: 595, height: 842 };
  const c = canvasSize(r);
  return { width: 595, height: Math.round((595 * c.h) / c.w) };
}
/** Capture size for the PDF image. A4 uses 200 dpi (1654 x 2339) instead of the 300 dpi print PNG: sharp on paper, far lighter on memory. */
export function pdfPixels(r: Ratio): { w: number; h: number } { return r === 'A4' ? { w: 1654, h: 2339 } : exportPixels(r); }

export function pdfPageHtml(imageDataUri: string, size: { width: number; height: number }): string {
  return `<!doctype html><html><head><meta charset="utf-8"><style>@page{size:${size.width}pt ${size.height}pt;margin:0}html,body{margin:0;padding:0;width:${size.width}pt;height:${size.height}pt;overflow:hidden}img{display:block;width:${size.width}pt;height:${size.height}pt}</style></head><body><img src="${imageDataUri}"/></body></html>`;
}
