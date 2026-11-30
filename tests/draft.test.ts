import assert from 'node:assert/strict';
import { parseDraft, offerDraft } from '../src/features/card/draft';
import { newDesign } from '../src/features/card/templates';

const base = newDesign({ text: 'شعر', title: 'غزل', poet: 'غالب' });
assert.equal(parseDraft(null), null); assert.equal(parseDraft(''), null); assert.equal(parseDraft('{not json'), null); assert.equal(parseDraft('"x"'), null);
const same = parseDraft(JSON.stringify(base))!;
assert.ok(same && same.text === 'شعر');
assert.equal(offerDraft(base, same), false, 'identical draft is not offered');
assert.equal(offerDraft(base, null), false);
const edited = parseDraft(JSON.stringify({ ...base, fontSize: 44 }))!;
assert.equal(offerDraft(base, edited), true, 'a changed draft is offered');
console.log('draft ✓');

// a restored draft opens dirty; saving makes it clean
import { createCardStore, isDirty } from '../src/features/card/store';
const rs = createCardStore(edited, Date.now, base);
assert.equal(isDirty(rs.getState()), true, 'restored draft counts as unsaved');
rs.getState().markSaved(); assert.equal(isDirty(rs.getState()), false);
assert.equal(isDirty(createCardStore(base).getState()), false, 'normal open is clean');
console.log('draft+store ✓');
