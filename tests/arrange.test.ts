import assert from 'node:assert/strict';
import { alignEls, boundsOf, copyStyle, distributeEls, moveWithSnap, pasteStyle, smartSnap, unionBox } from '../src/features/card/arrange';
import { groupEls, makeLine, makeShape, makeText, type DesignElement } from '../src/features/card/elements';

const cv = { w: 360, h: 450 };
const near = (a: number, b: number, m?: string) => assert.ok(Math.abs(a - b) < 1e-6, `${m ?? ''} ${a} != ${b}`);

// ---- bounds
assert.deepEqual(boundsOf({ x: 10, y: 20, w: 100, h: 40, rotation: 0 }), { x: 10, y: 20, w: 100, h: 40 });
const rb = boundsOf({ x: 0, y: 0, w: 100, h: 40, rotation: 90 }); near(rb.w, 40); near(rb.h, 100); near(rb.x + rb.w / 2, 50); near(rb.y + rb.h / 2, 20); // turns about its centre
assert.equal(unionBox([]), null); assert.deepEqual(unionBox([{ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 5, w: 10, h: 10 }]), { x: 0, y: 0, w: 30, h: 15 });

// ---- align: two or more -> common bounds; one -> canvas; locked stay
const a = makeShape({ x: 10, y: 10, w: 40, h: 40 }), b = makeShape({ x: 100, y: 80, w: 60, h: 20 }), c = makeShape({ x: 200, y: 200, w: 20, h: 20 });
let l: DesignElement[] = [a, b, c];
let r = alignEls(l, [a.id, b.id, c.id], 'left', cv); assert.deepEqual(r.map((e) => e.x), [10, 10, 10]);
r = alignEls(l, [a.id, b.id, c.id], 'right', cv); assert.deepEqual(r.map((e) => e.x + e.w), [220, 220, 220]);
r = alignEls(l, [a.id, b.id], 'top', cv); assert.deepEqual(r.map((e) => e.y), [10, 10, 200]); // c not selected: untouched
r = alignEls(l, [a.id, b.id], 'centerH', cv); near(r[0].x + 20, r[1].x + 30, 'centres meet');
r = alignEls(l, [a.id], 'centerH', cv); near(r[0].x + r[0].w / 2, 180, 'single element -> canvas centre');
r = alignEls(l, [a.id], 'bottom', cv); near(r[0].y + r[0].h, 450);
const lk = { ...b, locked: true } as DesignElement;
r = alignEls([a, lk], [a.id, lk.id], 'left', cv); assert.equal(r[1].x, 100, 'locked does not move'); assert.equal(r[0].x, 10, 'but a is already at the left of the pair');
r = alignEls([a, lk], [a.id, lk.id], 'right', cv); assert.equal(r[1].x, 100); near(r[0].x + r[0].w, 160, 'a aligns to the locked anchor');
assert.equal(alignEls(l, ['nope'], 'left', cv), l);

// ---- distribute: equal gaps, ends fixed, needs 3+
const d1 = makeShape({ x: 0, y: 0, w: 20, h: 20 }), d2 = makeShape({ x: 30, y: 50, w: 40, h: 20 }), d3 = makeShape({ x: 200, y: 100, w: 20, h: 20 });
const dh = distributeEls([d1, d2, d3], [d1.id, d2.id, d3.id], 'h');
assert.equal(dh[0].x, 0); assert.equal(dh[2].x, 200); near(dh[1].x - 20, 200 - (dh[1].x + 40), 'equal gaps'); near(dh[1].x, 90);
const dv = distributeEls([d1, d2, d3], [d1.id, d2.id, d3.id], 'v'); near(dv[1].y - 20, 100 - (dv[1].y + 20)); near(dv[1].y, 50);
assert.equal(distributeEls([d1, d2], [d1.id, d2.id], 'h').length, 2); assert.equal(distributeEls([d1, d2], [d1.id, d2.id], 'h')[1].x, 30);

// ---- smart snap: canvas lines, other elements, tolerance, guides
let s = smartSnap({ x: 3, y: 100, w: 50, h: 50 }, [], 360, 450, 5); assert.equal(s.dx, -3); assert.deepEqual(s.x, [0]);
s = smartSnap({ x: 155, y: 10, w: 50, h: 20 }, [], 360, 450, 5); assert.equal(s.dx, 0); // already centred at 180
s = smartSnap({ x: 153, y: 10, w: 50, h: 20 }, [], 360, 450, 5); assert.equal(s.dx, 2); assert.ok(s.x.includes(180));
s = smartSnap({ x: 100, y: 100, w: 40, h: 40 }, [{ x: 250, y: 103, w: 30, h: 60 }], 360, 450, 5); assert.equal(s.dy, 3, 'top edges line up'); assert.ok(s.y.includes(103));
s = smartSnap({ x: 100, y: 100, w: 40, h: 40 }, [{ x: 250, y: 300, w: 30, h: 30 }], 360, 450, 5); assert.deepEqual([s.dx, s.dy], [0, 0]); assert.deepEqual(s.x, []);
s = smartSnap({ x: 60, y: 60, w: 40, h: 40 }, [{ x: 160, y: 300, w: 40, h: 30 }], 360, 450, 5); assert.equal(s.dx, 0); // 60..100 vs 160.. -> too far

// ---- moveWithSnap: group moves together, locked stay, snap to others, clamp
const g1 = makeShape({ x: 40, y: 40, w: 40, h: 40 }), g2 = makeShape({ x: 100, y: 60, w: 40, h: 40 }), other = makeShape({ x: 300, y: 300, w: 30, h: 30 });
const grp = groupEls([g1, g2, other], [g1.id, g2.id]);
let m = moveWithSnap(grp.list, g1.id, 52, 62, cv, 0); // free move by (+12,+22): tolerance 0 -> no snapping
assert.deepEqual(m.list.map((e) => [e.x, e.y]), [[52, 62], [112, 82], [300, 300]]); assert.equal(m.list[2], grp.list[2], 'outsider untouched');
m = moveWithSnap(grp.list, g1.id, 40, 150, cv, 5); // union left edge stays 40; nothing near -> no snap, both moved by same dy
assert.equal(m.list[1].y - m.list[0].y, 20, 'relative layout kept');
const lockedMember = grp.list.map((e) => (e.id === g2.id ? ({ ...e, locked: true } as DesignElement) : e));
m = moveWithSnap(lockedMember, g1.id, 52, 62, cv, 0); assert.deepEqual([m.list[0].x, m.list[1].x], [52, 100], 'locked member stays');
assert.equal(moveWithSnap(lockedMember, g2.id, 1, 1, cv).list, lockedMember, 'locked element cannot be dragged');
m = moveWithSnap([g1, other], g1.id, 303, 40, cv, 5); assert.equal(m.list[0].x, 300, 'snaps left edge to the other element'); assert.ok(m.guides.x.includes(300));
m = moveWithSnap([g1], g1.id, -500, 9999, cv, 5); assert.ok(m.list[0].x >= 24 - 40 && m.list[0].y <= 450 - 24, 'cannot be dragged off the canvas');
const rot = makeShape({ x: 0, y: 0, w: 100, h: 20, rotation: 90 }); // visually 20 wide x 100 tall around centre (50,10)
m = moveWithSnap([rot], rot.id, -37, 100, cv, 5); near(boundsOf(m.list[0]).x, 0, 'rotated element snaps by what you see');

// ---- style copy/paste
const t1 = makeText({ text: 'one', color: '#C2255C', fontSize: 40, shadow: true, shadowBlur: 12, opacity: 0.8, x: 5, w: 123 });
const t2 = makeText({ text: 'two', color: '#000000', fontSize: 20, x: 77, w: 99 });
const clip = copyStyle(t1); assert.equal(clip.props.color, '#C2255C'); assert.ok(!('text' in clip.props) && !('x' in clip.props) && !('w' in clip.props), 'look only');
const p = pasteStyle(t2, clip)!; assert.equal(p.color, '#C2255C'); assert.equal((p as any).fontSize, 40); assert.equal(p.opacity, 0.8); assert.ok(!('text' in p));
const sh = makeShape({ fill: '#111111', stroke: '#222222', strokeWidth: 4, radius: 8, opacity: 0.5 });
const ps = pasteStyle(makeShape({}), copyStyle(sh))!; assert.deepEqual([ps.fill, (ps as any).stroke, (ps as any).strokeWidth, ps.opacity], ['#111111', '#222222', 4, 0.5]);
const pl = pasteStyle(makeLine({}), copyStyle(sh))!; assert.equal((pl as any).stroke, '#222222'); assert.ok(!('fill' in pl), 'only properties the target has');
assert.equal(pasteStyle(makeLine({}), copyStyle(t1)), null, 'text -> line shares nothing');
assert.equal(pasteStyle({ ...makeShape(), kind: 'unknown', raw: 1 } as any, clip), null);

console.log('arrange ✓');
