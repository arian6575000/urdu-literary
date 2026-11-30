import assert from 'node:assert/strict';
import { TEXT_PRESETS, presetPatch } from '../src/features/card/presets';
import { makeText, sanitizeElement } from '../src/features/card/elements';
import { contrast } from '../src/utils/color';

assert.equal(new Set(TEXT_PRESETS.map((p) => p.id)).size, TEXT_PRESETS.length, 'unique ids');
assert.ok(TEXT_PRESETS.length >= 8);
const KEYS = ['color', 'bgColor', 'padding', 'radius', 'shadow', 'shadowColor', 'shadowBlur', 'shadowX', 'shadowY', 'letterSpacing', 'lineHeight'].sort();
const base = makeText({ text: 'دلِ ناداں', fontSize: 33, x: 10, y: 20, w: 200, h: 70, runs: [{ s: 0, e: 2, color: '#ff0000' }] });
const looks = new Set<string>();
for (const p of TEXT_PRESETS) {
  assert.deepEqual(Object.keys(p.patch).sort(), KEYS, `${p.id} sets exactly the style keys`);
  const applied = { ...base, ...p.patch };
  assert.equal(applied.text, base.text); assert.equal(applied.fontSize, 33); assert.equal(applied.x, 10); assert.deepEqual(applied.runs, base.runs); // content/size/position/word styles untouched
  const clean = sanitizeElement(JSON.parse(JSON.stringify(applied))) as any;
  for (const k of KEYS) assert.deepEqual(clean[k], (applied as any)[k], `${p.id}.${k} survives sanitising`);
  if (p.patch.bgColor) assert.ok(contrast(p.patch.bgColor, p.patch.color) >= 4.5, `${p.id} label text is readable on its background`);
  looks.add(JSON.stringify(p.patch));
}
assert.equal(looks.size, TEXT_PRESETS.length, 'every preset looks different');
assert.equal(presetPatch('nope'), null); const a = presetPatch('gold')!; a.color = '#000000'; assert.notEqual(presetPatch('gold')!.color, '#000000', 'returns a copy');
console.log('presets ✓');
