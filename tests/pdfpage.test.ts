import assert from 'node:assert/strict';
import { pdfPageSize, pdfPixels, pdfPageHtml } from '../src/features/card/pdfPage';
import { RATIOS } from '../src/features/card/types';

assert.deepEqual(pdfPageSize('A4'), { width: 595, height: 842 });
assert.deepEqual(pdfPageSize('1:1'), { width: 595, height: 595 });
assert.deepEqual(pdfPageSize('9:16'), { width: 595, height: 1058 });
assert.deepEqual(pdfPixels('A4'), { w: 1654, h: 2339 });
assert.deepEqual(pdfPixels('4:5'), { w: 1080, h: 1350 });
// A4 capture keeps the sheet's proportions (within 1 px)
assert.ok(Math.abs(1654 / 2339 - 210 / 297) < 0.001);
for (const r of RATIOS) { const s = pdfPageSize(r.id); assert.ok(s.width > 0 && s.height > 0, r.id); }
const html = pdfPageHtml('data:image/jpeg;base64,AAA', pdfPageSize('A4'));
assert.ok(html.includes('size:595pt 842pt') && html.includes('src="data:image/jpeg;base64,AAA"') && html.includes('margin:0'));
console.log('pdfpage ✓');
