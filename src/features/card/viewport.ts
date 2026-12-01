// Canvas viewport (Pro UX): pinch-zoom and pan maths. Pure and unit-tested; the gesture plumbing lives in Viewport.tsx.
export interface Pt { x: number; y: number }
export interface View { m: number; x: number; y: number } // zoom multiplier (1 = fitted) and pan offset in screen px
export const MIN_ZOOM = 1, MAX_ZOOM = 4;

export const clampZoom = (m: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number.isFinite(m) ? m : 1));
export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
export const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/**
 * Pan limits: the (zoomed) content may be dragged until its edge reaches the viewport's far edge, never further, so the card can't
 * be flung out of sight. When the content is smaller than the viewport it stays centred (offset 0). Offsets are relative to centred.
 */
export function clampPan(v: View, content: { w: number; h: number }, box: { w: number; h: number }): View {
  const lim = (c: number, b: number) => Math.max(0, (c * v.m - b) / 2 + Math.min(c * v.m, b) * 0.25);
  const lx = lim(content.w, box.w), ly = lim(content.h, box.h);
  return { m: v.m, x: Math.min(lx, Math.max(-lx, v.x)), y: Math.min(ly, Math.max(-ly, v.y)) };
}

/**
 * Two-finger update: zoom by the change in finger distance, keep the content point that was under the start midpoint under the
 * current midpoint (so the card follows the fingers, like every photo viewer). `centre` = viewport centre in the same coordinates.
 */
export function pinch(start: { v: View; mid: Pt; d: number }, now: { mid: Pt; d: number }, centre: Pt): View {
  const m = clampZoom(start.v.m * (start.d > 0 ? now.d / start.d : 1));
  const k = m / start.v.m;
  // content point under the start midpoint, relative to the viewport centre and un-zoomed offset
  const px = start.mid.x - centre.x - start.v.x, py = start.mid.y - centre.y - start.v.y;
  return { m, x: now.mid.x - centre.x - px * k, y: now.mid.y - centre.y - py * k };
}

/** Double tap: zoom in around the tap, or back to fit when already zoomed. */
export function doubleTap(v: View, at: Pt, centre: Pt, target = 2.5): View {
  if (v.m > 1.05) return { m: 1, x: 0, y: 0 };
  return pinch({ v, mid: at, d: 1 }, { mid: { x: centre.x, y: centre.y }, d: target }, centre);
}

/** Where the floating toolbar goes: above the selection when there is room, else below; always fully inside the viewport. */
export function toolbarSpot(sel: { x: number; y: number; w: number; h: number }, tool: { w: number; h: number }, box: { w: number; h: number }, gap = 14): Pt {
  const cx = sel.x + sel.w / 2;
  let y = sel.y - tool.h - gap;
  if (y < 4) y = sel.y + sel.h + gap;
  y = Math.min(box.h - tool.h - 4, Math.max(4, y));
  const x = Math.min(box.w - tool.w - 4, Math.max(4, cx - tool.w / 2));
  return { x, y };
}
