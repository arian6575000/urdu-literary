// Magic resize (Phase 7): when the canvas changes shape, every element is re-laid out so nothing is lost off-canvas. Pure.
import type { DesignElement } from './elements';

const r2 = (n: number) => Math.round(n * 100) / 100;
export interface Canvas { w: number; h: number }

/**
 * Map elements from one canvas to another. Width is normally unchanged (360 design px), so the map is: y scales with the height
 * ratio `k`; when the canvas gets SHORTER, elements also shrink by `k` about the horizontal centre so they keep their proportions
 * (a similarity transform: the whole layout looks like a smaller copy). When it gets TALLER elements keep their size and only
 * spread vertically. Text size, strokes, corner radii and shadows scale with the element so the look stays the same.
 * Locked elements move too: changing the canvas is a global operation and a locked element off-canvas would be unreachable.
 */
export function remapForCanvas(list: DesignElement[], from: Canvas, to: Canvas): DesignElement[] {
  if (!list.length || (from.w === to.w && from.h === to.h) || from.h <= 0 || from.w <= 0) return list;
  const ky = to.h / from.h, kx = to.w / from.w;
  const s = Math.min(1, ky, kx); // size factor: never enlarge
  return list.map((e) => {
    const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
    const w = Math.max(1, r2(e.w * s)), h = Math.max(1, r2(e.h * s));
    const ncx = to.w / 2 + (cx - from.w / 2) * s, ncy = cy * ky;
    const base = { ...e, w, h, x: r2(ncx - w / 2), y: r2(ncy - h / 2) } as DesignElement;
    if (s === 1) return base;
    switch (base.kind) {
      case 'text': return { ...base, fontSize: r2(Math.max(6, base.fontSize * s)), letterSpacing: r2(base.letterSpacing * s), padding: r2(base.padding * s), radius: r2(base.radius * s), shadowBlur: r2(base.shadowBlur * s), shadowX: r2(base.shadowX * s), shadowY: r2(base.shadowY * s) };
      case 'shape': return { ...base, strokeWidth: r2(base.strokeWidth * s), radius: r2(base.radius * s) };
      case 'line': return { ...base, strokeWidth: r2(Math.max(0.5, base.strokeWidth * s)) };
      case 'svg': return { ...base, strokeWidth: r2(base.strokeWidth * s) };
      case 'image': return { ...base, radius: r2(base.radius * s) };
      default: return base;
    }
  });
}
