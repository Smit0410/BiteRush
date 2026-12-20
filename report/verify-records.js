// Verify the exported record PDF: every collection and every field name must appear.
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, 'build-db-tables.js'), 'utf8');
const s = src.indexOf('const COLLECTIONS = [');
const e = src.indexOf('\n];', s);
const COLLECTIONS = eval(src.slice(s + 'const COLLECTIONS = '.length, e + 3));
const DATA = JSON.parse(fs.readFileSync(path.join(__dirname, 'sample-data.json'), 'utf8'));

(async () => {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const file = path.join(__dirname, 'BiteRush-Database-Records.pdf');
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

  const labels = (flat.match(/Table 4\.\d+/g) || []).length;
  const records = Object.values(DATA).reduce((n, rows) => n + Math.min(rows.length, 5), 0);

  console.log('pages:', doc.numPages);
  console.log('table labels in pdf:', labels);
  console.log('collections:', COLLECTIONS.length);
  console.log('field columns:', COLLECTIONS.reduce((n, c) => n + c.fields.length, 0));
  console.log('record rows:', records);
  console.log(missing.length ? 'MISSING: ' + missing.join(', ') : 'ALL COLLECTIONS AND FIELDS PRESENT');
})();
