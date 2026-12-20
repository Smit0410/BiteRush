// Verify the exported PDF: every collection and every field name must appear.
const fs = require('fs');
const path = require('path');


// Reuse the exact field data that the builder writes.
const src = fs.readFileSync(path.join(__dirname, 'build-db-tables.js'), 'utf8');
const start = src.indexOf('const COLLECTIONS = [');
const end = src.indexOf('\n];', start);
const COLLECTIONS = eval(src.slice(start + 'const COLLECTIONS = '.length, end + 3));

(async () => {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const file = path.join(__dirname, 'BiteRush-Database-Tables.pdf');
  const doc = await pdfjs.getDocument({ data: new Uint8Array(fs.readFileSync(file)) }).promise;
  let text = '';
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map((it) => it.str).join(' ') + '\n';
  }
  const flat = text.replace(/\s+/g, ' ');

  const missing = [];
  COLLECTIONS.forEach((c) => {
    if (!flat.includes(c.collection)) missing.push(`collection:${c.collection}`);
    c.fields.forEach(([f]) => {
      if (!flat.includes(f)) missing.push(`${c.collection}.${f}`);
    });
  });

  const rows = COLLECTIONS.reduce((s, c) => s + c.fields.length, 0);
  const tables = (flat.match(/Table 4\.\d+/g) || []).length;
  const biggestChunk = Math.max(...COLLECTIONS.map((c) => (c.fields.length % 5 === 0 ? 5 : c.fields.length % 5)));

  console.log('pages:', doc.numPages);
  console.log('table labels in pdf:', tables);
  console.log('collections:', COLLECTIONS.length);
  console.log('field rows:', rows);
  console.log('largest table chunk:', biggestChunk);
  console.log(missing.length ? 'MISSING: ' + missing.join(', ') : 'ALL FIELDS PRESENT');
})();
