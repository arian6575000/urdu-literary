import assert from 'node:assert/strict';
import { GRADIENT_PRESETS, gradientPoints, makeShape, makeSvg, sanitizeElement } from '../src/features/card/elements';
import { copyStyle, pasteStyle } from '../src/features/card/arrange';

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);
let p = gradientPoints(0); near(p.x1, 0); near(p.x2, 1); near(p.y1, 0.5); near(p.y2, 0.5); // left -> right
p = gradientPoints(90); near(p.y1, 0); near(p.y2, 1); near(p.x1, 0.5); // top -> bottom

assert.equal(makeShape().gradient, null);
const g = { from: '#112233', to: '#445566', angle: 45 };
const s = sanitizeElement(JSON.parse(JSON.stringify(makeShape({ gradient: g })))) as any;
assert.deepEqual(s.gradient, g, 'round trip');
assert.equal((sanitizeElement({ ...makeShape(), gradient: { from: 'x', to: null } }) as any).gradient, null, 'junk dropped');
assert.equal((sanitizeElement({ ...makeShape(), gradient: 'red' }) as any).gradient, null);
assert.equal((sanitizeElement({ ...makeShape(), gradient: { from: '#000000', to: '#ffffff', angle: 9999 } }) as any).gradient.angle, 360, 'angle clamped');
assert.equal((sanitizeElement({ kind: 'shape', id: 'old' }) as any).gradient, null, 'old designs load without gradient');
assert.deepEqual((sanitizeElement(makeSvg({ paths: ['M0 0'], gradient: g })) as any).gradient, g);
assert.ok(GRADIENT_PRESETS.every((x) => sanitizeElement({ ...makeShape(), gradient: x }) && (sanitizeElement({ ...makeShape(), gradient: x }) as any).gradient));

const clip = copyStyle(makeShape({ gradient: g }));
assert.deepEqual((pasteStyle(makeShape(), clip) as any).gradient, g, 'style paste carries the gradient');
console.log('gradient ✓');
