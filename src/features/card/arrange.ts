// Phase 5+ precision tools: align / distribute, smart guides (snap to other elements), group-aware move, style copy/paste.
// Pure (no React Native), so every rule is unit-tested in node.
import { renderable, withGroup, type DesignElement, type ElementKind } from './elements';

export interface Box { x: number; y: number; w: number; h: number }
type Rot = { x: number; y: number; w: number; h: number; rotation: number };

/** Axis-aligned bounding box of an element after rotation (what the eye sees). */
export function boundsOf(e: Rot): Box {
  const t = (e.rotation * Math.PI) / 180, c = Math.abs(Math.cos(t)), s = Math.abs(Math.sin(t));
  const bw = e.w * c + e.h * s, bh = e.w * s + e.h * c, cx = e.x + e.w / 2, cy = e.y + e.h / 2;
  return { x: cx - bw / 2, y: cy - bh / 2, w: bw, h: bh };
}
export function unionBox(bs: Box[]): Box | null {
  if (!bs.length) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const b of bs) { x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

export type AlignMode = 'left' | 'centerH' | 'right' | 'top' | 'middleV' | 'bottom';
/**
 * Align the chosen elements. Two or more: to their common bounds. One: to the canvas. Locked elements never move,
 * but still count as the anchor when they are part of the selection.
 */
export function alignEls(list: DesignElement[], ids: string[], mode: AlignMode, canvas: { w: number; h: number }): DesignElement[] {
  const set = new Set(ids); const sel = list.filter((e) => set.has(e.id));
  if (!sel.length) return list;
  const ref = sel.length >= 2 ? unionBox(sel.map(boundsOf))! : { x: 0, y: 0, w: canvas.w, h: canvas.h };
  return list.map((e) => {
    if (!set.has(e.id) || e.locked) return e;
    const b = boundsOf(e); let dx = 0, dy = 0;
    if (mode === 'left') dx = ref.x - b.x; else if (mode === 'centerH') dx = ref.x + ref.w / 2 - (b.x + b.w / 2); else if (mode === 'right') dx = ref.x + ref.w - (b.x + b.w);
    else if (mode === 'top') dy = ref.y - b.y; else if (mode === 'middleV') dy = ref.y + ref.h / 2 - (b.y + b.h / 2); else dy = ref.y + ref.h - (b.y + b.h);
    return dx || dy ? ({ ...e, x: e.x + dx, y: e.y + dy } as DesignElement) : e;
  });
}

/** Equal gaps between three or more elements; the outermost two stay where they are. */
export function distributeEls(list: DesignElement[], ids: string[], axis: 'h' | 'v'): DesignElement[] {
  const set = new Set(ids); const sel = list.filter((e) => set.has(e.id));
  if (sel.length < 3) return list;
  const pos = (b: Box) => (axis === 'h' ? b.x : b.y), size = (b: Box) => (axis === 'h' ? b.w : b.h);
  const items = sel.map((e) => ({ e, b: boundsOf(e) })).sort((a, b) => pos(a.b) - pos(b.b));
  const first = items[0].b, last = items[items.length - 1].b;
  const total = items.reduce((s, i) => s + size(i.b), 0);
  const gap = (pos(last) + size(last) - pos(first) - total) / (items.length - 1);
  const delta = new Map<string, number>(); let cur = pos(first) + size(first) + gap;
  for (let i = 1; i < items.length - 1; i++) { delta.set(items[i].e.id, cur - pos(items[i].b)); cur += size(items[i].b) + gap; }
  return list.map((e) => {
    const d = delta.get(e.id);
    if (d === undefined || e.locked || Math.abs(d) < 1e-6) return e;
    return (axis === 'h' ? { ...e, x: e.x + d } : { ...e, y: e.y + d }) as DesignElement;
  });
}

export interface Guides { x: number[]; y: number[] }
export const NO_GUIDES: Guides = { x: [], y: [] };
export interface SnapResult extends Guides { dx: number; dy: number }

/**
 * Snap box `m` (left / centre / right and top / middle / bottom) to the canvas edges + centre lines and to the same lines of other
 * elements, when within `tol` design px. Returns the correction (dx, dy) and the guide lines to draw (design px).
 */
export function smartSnap(m: Box, others: Box[], cw: number, ch: number, tol = 5): SnapResult {
  const xs = [0, cw / 2, cw], ys = [0, ch / 2, ch];
  for (const o of others) { xs.push(o.x, o.x + o.w / 2, o.x + o.w); ys.push(o.y, o.y + o.h / 2, o.y + o.h); }
  const mx = [m.x, m.x + m.w / 2, m.x + m.w], my = [m.y, m.y + m.h / 2, m.y + m.h];
  const best = (mv: number[], cand: number[]) => { let d = Infinity; for (const a of mv) for (const c of cand) { const k = c - a; if (Math.abs(k) <= tol && Math.abs(k) < Math.abs(d)) d = k; } return d === Infinity ? 0 : d; };
  const lines = (mv: number[], cand: number[], d: number) => { const out = new Set<number>(); for (const a of mv) for (const c of cand) if (Math.abs(a + d - c) < 0.5) out.add(Math.round(c * 100) / 100); return [...out]; };
  const dx = best(mx, xs), dy = best(my, ys);
  return { dx, dy, x: lines(mx, xs, dx), y: lines(my, ys, dy) };
}

/**
 * Drag handler for the canvas: moves the dragged element AND the rest of its group, snaps the group's bounds to the canvas and to
 * other elements, and keeps at least `keep` px of it on the canvas. (x, y) is where the dragged element's top-left should go.
 * Locked members of a group stay put; a locked element cannot be dragged at all.
 */
export function moveWithSnap(list: DesignElement[], id: string, x: number, y: number, canvas: { w: number; h: number }, tol = 5, keep = 24): { list: DesignElement[]; guides: Guides } {
  const e = list.find((i) => i.id === id);
  if (!e || e.locked) return { list, guides: NO_GUIDES };
  const ids = new Set(withGroup(list, id));
  const movable = list.filter((i) => ids.has(i.id) && !i.locked);
  const u = unionBox(movable.map(boundsOf))!;
  let dx = x - e.x, dy = y - e.y;
  const others = renderable(list).filter((o) => !ids.has(o.id)).map(boundsOf);
  const sn = smartSnap({ x: u.x + dx, y: u.y + dy, w: u.w, h: u.h }, others, canvas.w, canvas.h, tol);
  dx += sn.dx; dy += sn.dy;
  const nx = u.x + dx, ny = u.y + dy;
  const kx = Math.min(keep, u.w), ky = Math.min(keep, u.h); // tiny objects only need to keep what they have
  dx += Math.max(kx - u.w, Math.min(canvas.w - kx, nx)) - nx; dy += Math.max(ky - u.h, Math.min(canvas.h - ky, ny)) - ny;
  const moved = new Set(movable.map((i) => i.id));
  return { list: list.map((i) => (moved.has(i.id) ? ({ ...i, x: i.x + dx, y: i.y + dy } as DesignElement) : i)), guides: { x: sn.x, y: sn.y } };
}

// ---------- style copy / paste
const STYLE_KEYS: Record<ElementKind, string[]> = {
  text: ['font', 'fontSize', 'lineHeight', 'letterSpacing', 'align', 'dir', 'color', 'bgColor', 'padding', 'radius', 'shadow', 'shadowColor', 'shadowBlur', 'shadowX', 'shadowY', 'vAlign'],
  shape: ['fill', 'gradient', 'stroke', 'strokeWidth', 'radius'], line: ['stroke', 'strokeWidth', 'dashed', 'arrow'], svg: ['fill', 'gradient', 'stroke', 'strokeWidth'], image: ['fit', 'radius'], unknown: [],
};
export interface StyleClip { kind: ElementKind; opacity: number; props: Record<string, unknown> }
/** Look only (never content, size, position or rotation). */
export function copyStyle(e: DesignElement): StyleClip {
  const props: Record<string, unknown> = {};
  for (const k of STYLE_KEYS[e.kind]) props[k] = (e as unknown as Record<string, unknown>)[k];
  return { kind: e.kind, opacity: e.opacity, props };
}
/** Patch that applies a copied style to `target`: every property both kinds share (so shape <-> ornament works), plus opacity. */
export function pasteStyle(target: DesignElement, clip: StyleClip): Partial<DesignElement> | null {
  if (target.kind === 'unknown') return null;
  const patch: Record<string, unknown> = {};
  for (const k of STYLE_KEYS[target.kind]) if (k in clip.props) patch[k] = clip.props[k];
  if (!Object.keys(patch).length && clip.kind !== target.kind) return null;
  patch.opacity = clip.opacity;
  return patch as Partial<DesignElement>;
}
