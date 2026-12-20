// Check that the record tables are inside the main report with the right numbers.
const path = require('path');
const fs = require('fs');

const pdf = process.argv[2] || path.join(__dirname, 'BiteRush-Project-Report.pdf');

(async () => {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const data = new Uint8Array(fs.readFileSync(pdf));
  const doc = await pdfjs.getDocument({ data, useSystemFonts: true }).promise;
  let flat = '';
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const text = await page.getTextContent();
    flat += text.items.map((it) => it.str).join(' ') + '\n';
  }
  const nums = [...flat.matchAll(/Table 3\.(\d+)/g)].map((m) => Number(m[1]));
  const uniq = [...new Set(nums)].sort((a, b) => a - b);
  console.log('pages:', doc.numPages);
  console.log('table 3.x labels found:', uniq.length);
  console.log('first:', uniq[0], 'last:', uniq[uniq.length - 1]);
  const missing = [];
  for (let n = 6; n <= 71; n++) if (!uniq.includes(n)) missing.push(n);
  console.log('missing numbers:', missing.length ? missing.join(', ') : 'none');
  console.log('users record rows present:', /users collection records/.test(flat));
  console.log('empty collection note:', /No records stored in this collection/.test(flat));
})();
