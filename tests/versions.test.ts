import assert from 'node:assert/strict';
import { addVersion, parseVersions, ageOf, MAX_VERSIONS, type Version } from '../src/features/card/versions';
import { createCardStore } from '../src/features/card/store';
import { newDesign } from '../src/features/card/templates';

const d0 = newDesign({ text: 'شعر', title: '', poet: '' });
const d1 = { ...d0, fontSize: 40 }, d2 = { ...d0, fontSize: 44 };
let l: Version[] = [];
l = addVersion(l, d0, 1000); assert.equal(l.length, 1);
assert.equal(addVersion(l, d0, 2000), l, 'unchanged save adds nothing');
l = addVersion(l, d1, 2000); assert.equal(l.length, 2); assert.equal(l[0].design.fontSize, 40, 'newest first');
for (let i = 0; i < 30; i++) l = addVersion(l, { ...d0, fontSize: 20 + (i % 50) + 100 + i }, 3000 + i);
assert.equal(l.length, MAX_VERSIONS, 'list is capped');
// defensive parse
assert.deepEqual(parseVersions(null), []); assert.deepEqual(parseVersions('{bad'), []); assert.deepEqual(parseVersions('{}'), []);
const round = parseVersions(JSON.stringify([{ at: 1, design: d0 }, { at: 5, design: d1 }, { at: 'x', design: d1 }, { at: 3 }, null]));
assert.equal(round.length, 2); assert.equal(round[0].at, 5, 'sorted newest first');
// age
assert.deepEqual(ageOf(0, 30_000), { n: 0, unit: 'now' }); assert.deepEqual(ageOf(0, 5 * 60_000), { n: 5, unit: 'm' });
assert.deepEqual(ageOf(0, 3 * 3600_000), { n: 3, unit: 'h' }); assert.deepEqual(ageOf(0, 2 * 86400_000), { n: 2, unit: 'd' });
assert.deepEqual(ageOf(10_000, 0), { n: 0, unit: 'now' }, 'clock skew never goes negative');
// restoring a version is ONE undoable step
const st = createCardStore(d0); st.getState().setDesign(d2);
assert.equal(st.getState().design.fontSize, 44); st.getState().undo(); assert.equal(st.getState().design.fontSize, d0.fontSize);
console.log('versions ✓');
