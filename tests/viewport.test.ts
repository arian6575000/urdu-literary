import assert from 'node:assert/strict';
import { clampZoom, clampPan, pinch, doubleTap, toolbarSpot, dist, mid, MAX_ZOOM } from '../src/features/card/viewport';

const close = (a: number, b: number, m = '') => assert.ok(Math.abs(a - b) < 1e-6, `${m} ${a} vs ${b}`);
assert.equal(clampZoom(0.2), 1); assert.equal(clampZoom(99), MAX_ZOOM); assert.equal(clampZoom(NaN), 1); assert.equal(clampZoom(2), 2);
close(dist({ x: 0, y: 0 }, { x: 3, y: 4 }), 5); assert.deepEqual(mid({ x: 0, y: 0 }, { x: 4, y: 2 }), { x: 2, y: 1 });

// pinch: fingers apart 2x -> zoom 2x; the content point under the midpoint stays under the midpoint
const centre = { x: 200, y: 300 };
const s = { v: { m: 1, x: 0, y: 0 }, mid: { x: 260, y: 340 }, d: 100 };
const r = pinch(s, { mid: { x: 260, y: 340 }, d: 200 }, centre);
close(r.m, 2); // same midpoint: content point (60,40 from centre) now at 2x => pan must shift by -(60,40)
close(r.x, -60); close(r.y, -40);
// midpoint following the fingers: translation only
const t = pinch(s, { mid: { x: 300, y: 360 }, d: 100 }, centre); close(t.m, 1); close(t.x, 40); close(t.y, 20);
// zoom is clamped
assert.equal(pinch(s, { mid: s.mid, d: 100000 }, centre).m, MAX_ZOOM);
assert.equal(pinch(s, { mid: s.mid, d: 1 }, centre).m, 1);
assert.equal(pinch({ ...s, d: 0 }, { mid: s.mid, d: 50 }, centre).m, 1, 'zero start distance is safe');

// pan clamp: centred when it fits, bounded when zoomed
const content = { w: 300, h: 400 }, box = { w: 400, h: 600 };
const c0 = clampPan({ m: 1, x: 50, y: -80 }, content, box); assert.ok(Math.abs(c0.x) <= 25 && Math.abs(c0.y) <= 50, 'content smaller than the viewport barely moves');
const c1 = clampPan({ m: 1, x: 999, y: -999 }, content, box); assert.ok(Math.abs(c1.x) <= 100 && Math.abs(c1.y) <= 150, 'small content cannot be flung far');
const c3 = clampPan({ m: 3, x: 99999, y: 99999 }, content, box); assert.ok(c3.x > 0 && c3.x < 99999 && c3.y > 0 && c3.y < 99999);
const c4 = clampPan({ m: 3, x: -99999, y: -99999 }, content, box); close(c4.x, -c3.x); close(c4.y, -c3.y);

// double tap toggles
const z = doubleTap({ m: 1, x: 0, y: 0 }, { x: 260, y: 340 }, centre); assert.ok(z.m > 2);
assert.deepEqual(doubleTap(z, { x: 10, y: 10 }, centre), { m: 1, x: 0, y: 0 });

// toolbar placement
const tb = { w: 200, h: 44 }, vb = { w: 400, h: 600 };
assert.deepEqual(toolbarSpot({ x: 150, y: 300, w: 100, h: 80 }, tb, vb), { x: 100, y: 242 }, 'above, centred');
assert.equal(toolbarSpot({ x: 150, y: 10, w: 100, h: 80 }, tb, vb).y, 104, 'no room above -> below');
const edge = toolbarSpot({ x: 0, y: 300, w: 20, h: 20 }, tb, vb); assert.equal(edge.x, 4);
const edge2 = toolbarSpot({ x: 390, y: 300, w: 20, h: 20 }, tb, vb); assert.equal(edge2.x, 196);
const low = toolbarSpot({ x: 150, y: 590, w: 100, h: 80 }, tb, vb); assert.ok(low.y + tb.h <= 600 - 4 + 1e-9);
console.log('viewport ✓');
