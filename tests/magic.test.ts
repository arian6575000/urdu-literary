import assert from 'node:assert/strict';
import { remapForCanvas } from '../src/features/card/magic';
import { makeLine, makeShape, makeText, type DesignElement } from '../src/features/card/elements';
import { canvasSize, exportPixels } from '../src/features/card/types';
import { createCardStore } from '../src/features/card/store';
import { BASE_DESIGN } from '../src/features/card/templates';

const near = (a: number, b: number, m = '') => assert.ok(Math.abs(a - b) < 0.02, `${m} ${a} != ${b}`);
const p45 = canvasSize('4:5'), wide = canvasSize('16:9'), story = canvasSize('9:16'), a4 = canvasSize('A4');
assert.deepEqual(a4, { w: 360, h: 509 }); assert.deepEqual(exportPixels('A4'), { w: 2480, h: 3508 }); assert.equal(exportPixels('1:1').w, 1080);

// taller -> shorter: nothing may end up off the canvas, proportions kept
const t = makeText({ text: 'x', x: 60, y: 380, w: 240, h: 60, fontSize: 28 }); // near the bottom of 4:5
const s = makeShape({ x: 10, y: 10, w: 100, h: 100, strokeWidth: 4, radius: 10 });
const out = remapForCanvas([t, s], p45, wide) as any[];
for (const e of out) { assert.ok(e.y >= -0.01 && e.y + e.h <= wide.h + 0.01, `inside vertically ${e.y}+${e.h}`); assert.ok(e.x >= -0.01 && e.x + e.w <= 360.01, 'inside horizontally'); }
const k = wide.h / p45.h;
near(out[0].w, 240 * k); near(out[0].h, 60 * k); near(out[0].fontSize, 28 * k, 'font scales'); near(out[1].strokeWidth, 4 * k); near(out[1].radius, 10 * k);
near(out[0].x + out[0].w / 2, 180, 'centred element stays centred'); near(out[0].y + out[0].h / 2, (380 + 30) * k, 'centre scales vertically');

// shorter -> taller: sizes kept, positions spread
const back = remapForCanvas([makeShape({ x: 100, y: 50, w: 80, h: 40 })], wide, story)[0];
near(back.w, 80); near(back.h, 40); near(back.y + 20, 70 * (story.h / wide.h));

// same canvas / empty list: same reference; locked elements move too; groups keep relative layout
const l = [makeLine({})]; assert.equal(remapForCanvas(l, p45, p45), l); assert.deepEqual(remapForCanvas([], p45, wide), []);
const lk = { ...makeShape({ y: 400 }), locked: true } as DesignElement; assert.ok(remapForCanvas([lk], p45, wide)[0].y < 400);
const a = makeShape({ x: 40, y: 100, w: 50, h: 50, groupId: 'g' }), b = makeShape({ x: 120, y: 300, w: 50, h: 50, groupId: 'g' });
const [ra, rb] = remapForCanvas([a, b], p45, wide); near((rb.y - ra.y) / (rb.x - ra.x), (300 - 100) / (120 - 40) * 1, 'similarity keeps direction'); assert.equal(ra.groupId, 'g');
assert.ok(Number.isFinite(remapForCanvas([makeShape({ w: 1, h: 1 })], p45, wide)[0].w));

// store: one undo step restores ratio AND elements
const st = createCardStore({ ...BASE_DESIGN, elements: [t] });
st.getState().update({ ratio: '16:9' }); assert.equal(st.getState().design.ratio, '16:9'); assert.notEqual(st.getState().design.elements[0].y, 380);
st.getState().undo(); assert.equal(st.getState().design.ratio, '4:5'); assert.equal(st.getState().design.elements[0].y, 380);
const n = st.getState().past.length; st.getState().update({ ratio: '4:5' }); assert.equal(st.getState().past.length, n + 1, 'a ratio change is one undo step (and elements round-trip)');
console.log('magic resize ✓');
