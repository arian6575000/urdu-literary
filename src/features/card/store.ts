import { createStore, type StoreApi } from 'zustand/vanilla';
import { mix, readableOn, contrast } from '../../utils/color';
import { BASE_DESIGN, applyTemplate, newDesign } from './templates';
import { remapForCanvas } from './magic';
import { addEl, duplicateEl, groupEls, moveEl, removeEl, reorderEl, ungroupEls, updateEl, type DesignElement, type Reorder } from './elements';
import { canvasSize, type BgSpec, type CardDesign } from './types';

/**
 * The editor's single source of truth. Every tool writes here, the preview/thumbnails/export read from here.
 * History: updates sharing a `key` within 1.5 s collapse into ONE undo step, so dragging a slider is one step, not fifty.
 */
export interface CardState {
  design: CardDesign; past: CardDesign[]; future: CardDesign[]; savedJson: string; lastKey: string | null; lastAt: number;
  update(patch: Partial<CardDesign>, key?: string): void;
  setBg(bg: BgSpec, key?: string): void;
  setTemplate(id: string): void;
  resetDesign(): void;
  /** Replace the whole design as one undoable step (restore an older version). */
  setDesign(d: CardDesign): void;
  /** Scene-graph edits (all undoable; edits sharing a `key` coalesce like sliders). Locked elements ignore everything except lock/visible/name. */
  addElement(el: DesignElement): void;
  /** Several elements as ONE undo step (e.g. the two misras of a sher). */
  addElements(els: DesignElement[]): void;
  /** Replace the whole element list as one step (align, distribute, group move, bulk delete). */
  setElements(els: DesignElement[], key?: string): void;
  patchElement(id: string, patch: Partial<DesignElement>, key?: string): void;
  removeElement(id: string): void;
  duplicateElement(id: string): string | null;
  reorderElement(id: string, op: Reorder): void;
  moveElement(id: string, index: number): void;
  groupElements(ids: string[]): string | null;
  ungroupElements(groupId: string): void;
  undo(): void; redo(): void; markSaved(): void;
}
export type CardStore = StoreApi<CardState>;
const HISTORY = 80, WINDOW = 1500;

/** Mid colour of a background (used to keep text readable). */
export const bgMid = (bg: BgSpec) => (bg.kind === 'solid' ? bg.color : mix(bg.from, bg.to, 0.5));

/** `saved` = the design as last persisted (defaults to `initial`); passing a different `initial` opens the editor already dirty, e.g. a restored draft. */
export function createCardStore(initial: CardDesign, now: () => number = Date.now, saved: CardDesign = initial): CardStore {
  return createStore<CardState>((set, get) => {
    const commit = (next: CardDesign, key?: string) => {
      const s = get(); const t = now();
      const merge = !!key && key === s.lastKey && t - s.lastAt < WINDOW;
      set({ design: next, past: merge ? s.past : [...s.past, s.design].slice(-HISTORY), future: [], lastKey: key ?? null, lastAt: t });
    };
    return {
      design: initial, past: [], future: [], savedJson: JSON.stringify(saved), lastKey: null, lastAt: 0,
      // changing the canvas shape (`ratio`) re-lays out the elements to fit (magic resize), all in the SAME undo step
      update: (patch, key) => { const d = get().design; const els = patch.ratio && patch.ratio !== d.ratio && !patch.elements ? remapForCanvas(d.elements, canvasSize(d.ratio), canvasSize(patch.ratio)) : d.elements; commit({ ...d, ...patch, elements: patch.elements ?? els }, key); },
      setBg: (bg, key) => {
        const d = get().design;
        // keep text readable: only when the new background makes it hard to read (WCAG large-text 3:1)
        const textColor = contrast(bgMid(bg), d.textColor) < 3 ? readableOn(bgMid(bg)) : d.textColor;
        commit({ ...d, bg, textColor }, key);
      },
      setTemplate: (id) => commit(applyTemplate(get().design, id)),
      setDesign: (d) => { if (JSON.stringify(d) !== JSON.stringify(get().design)) commit(d); },
      resetDesign: () => { const d = get().design; commit({ ...newDesign({ text: d.text, title: d.title, poet: d.poet }), elements: d.elements }); }, // the look resets, the user's own elements stay
      addElement: (el) => { const d = get().design; const els = addEl(d.elements, el); if (els !== d.elements) commit({ ...d, elements: els }); },
      addElements: (els) => { const d = get().design; let list = d.elements; for (const el of els) list = addEl(list, el); if (list !== d.elements) commit({ ...d, elements: list }); },
      setElements: (els, key) => { const d = get().design; if (els !== d.elements) commit({ ...d, elements: els }, key); },
      patchElement: (id, patch, key) => { const d = get().design; const els = updateEl(d.elements, id, patch); if (els.some((e, i) => e !== d.elements[i])) commit({ ...d, elements: els }, key); },
      removeElement: (id) => { const d = get().design; const e = d.elements.find((x) => x.id === id); if (e && !e.locked) commit({ ...d, elements: removeEl(d.elements, id) }); },
      duplicateElement: (id) => { const d = get().design; const r = duplicateEl(d.elements, id); if (r.id) commit({ ...d, elements: r.list }); return r.id; },
      reorderElement: (id, op) => { const d = get().design; const els = reorderEl(d.elements, id, op); if (els !== d.elements) commit({ ...d, elements: els }); },
      moveElement: (id, index) => { const d = get().design; const els = moveEl(d.elements, id, index); if (els !== d.elements) commit({ ...d, elements: els }); },
      groupElements: (ids) => { const d = get().design; const r = groupEls(d.elements, ids); if (r.groupId) commit({ ...d, elements: r.list }); return r.groupId; },
      ungroupElements: (gid) => { const d = get().design; commit({ ...d, elements: ungroupEls(d.elements, gid) }); },
      undo: () => { const s = get(); if (!s.past.length) return; set({ design: s.past[s.past.length - 1], past: s.past.slice(0, -1), future: [s.design, ...s.future], lastKey: null }); },
      redo: () => { const s = get(); if (!s.future.length) return; set({ design: s.future[0], past: [...s.past, s.design], future: s.future.slice(1), lastKey: null }); },
      markSaved: () => set({ savedJson: JSON.stringify(get().design) }),
    };
  });
}
export const isDirty = (s: CardState) => JSON.stringify(s.design) !== s.savedJson;
export { BASE_DESIGN };
