// Build the database record tables: for every collection, up to five real
// records, five field columns per table, in the report's orange and white theme.
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, AlignmentType, BorderStyle, Footer, PageNumber, VerticalAlign,
} = require('docx');

const FONT = 'Times New Roman';
const OUT_DOCX = path.join(__dirname, 'BiteRush-Database-Records.docx');

const src = fs.readFileSync(path.join(__dirname, 'build-db-tables.js'), 'utf8');
const s = src.indexOf('const COLLECTIONS = [');
const e = src.indexOf('\n];', s);
const COLLECTIONS = eval(src.slice(s + 'const COLLECTIONS = '.length, e + 3));
const DATA = JSON.parse(fs.readFileSync(path.join(__dirname, 'sample-data.json'), 'utf8'));

/* --------------------------------------------------------------- layout ---- */

const FIELDS_PER_TABLE = 5;
const MAX_ROWS = 5;
const WIDTH = 10506;          // A4 portrait, 700 twip margins
const SR_W = 620;
const COL_W = Math.floor((WIDTH - SR_W) / FIELDS_PER_TABLE);
const SIZE = 13;              // 6.5 pt
const ORANGE = 'B4691F';
const BORDER = 'D9B98C';

const line = { style: BorderStyle.SINGLE, size: 4, color: BORDER };
const borders = { top: line, bottom: line, left: line, right: line, insideHorizontal: line, insideVertical: line };

const cell = (text, width, opts = {}) =>
  new TableCell({
    width: { size: width, type: WidthType.DXA },
    shading: opts.fill ? { fill: opts.fill } : undefined,
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 16, bottom: 16, left: 55, right: 55 },
    children: [
      new Paragraph({
        alignment: opts.center ? AlignmentType.CENTER : AlignmentType.LEFT,
        spacing: { before: 0, after: 0, line: 200 },
        keepNext: !!opts.keepNext,
        children: [new TextRun({ text, font: FONT, size: SIZE, bold: !!opts.bold, color: opts.color })],
      }),
    ],
  });

// Split each collection's fields into groups of five; every group is one table
// that shows the same five records.
const tables = [];
COLLECTIONS.forEach((c) => {
  const rows = DATA[c.collection] || [];
  const n = Math.ceil(c.fields.length / FIELDS_PER_TABLE);
  const base = Math.floor(c.fields.length / n);
  const extra = c.fields.length % n;
  let at = 0;
  for (let t = 0; t < n; t++) {
    const size = base + (t < extra ? 1 : 0);
    tables.push({ collection: c.collection, fields: c.fields.slice(at, at + size).map((f) => f[0]), rows, start: at });
    at += size;
  }
});

const blocks = tables.map((t, idx) => {
  const cont = t.start > 0 ? ' (contd.)' : '';
  const label = new Paragraph({
    spacing: { before: 60, after: 18, line: 200 },
    keepNext: true,
    children: [new TextRun({ text: `Table 4.${idx + 1} : ${t.collection}${cont}`, font: FONT, size: SIZE + 1, bold: true })],
  });

  const colW = Math.floor((WIDTH - SR_W) / t.fields.length);

  const header = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: [
      cell('Sr. No.', SR_W, { bold: true, center: true, fill: ORANGE, color: 'FFFFFF', keepNext: true }),
      ...t.fields.map((f) => cell(f, colW, { bold: true, fill: ORANGE, color: 'FFFFFF', keepNext: true })),
    ],
  });

  const body = [];
  const shown = Math.min(t.rows.length, MAX_ROWS);
  for (let r = 0; r < shown; r++) {
    const rec = t.rows[r];
    body.push(
      new TableRow({
        cantSplit: true,
        children: [
          cell(String(r + 1), SR_W, { center: true, keepNext: r < shown - 1 }),
          ...t.fields.map((f) => cell(rec[f], colW, { keepNext: r < shown - 1 })),
        ],
      })
    );
  }
  if (!shown) {
    body.push(
      new TableRow({
        cantSplit: true,
        children: [
          cell('—', SR_W, { center: true }),
          ...t.fields.map((f, i) =>
            cell(i === 0 && t.start === 0 ? 'No records stored in this collection' : '—', colW)
          ),
        ],
      })
    );
  }

  return [
    label,
    new Table({
      width: { size: WIDTH, type: WidthType.DXA },
      columnWidths: [SR_W, ...t.fields.map(() => colW)],
      borders,
      rows: [header, ...body],
    }),
  ];
});

const heading = [
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 30, line: 260 },
    children: [new TextRun({ text: 'DATABASE DESIGN AND COLLECTION STRUCTURE', font: FONT, size: 26, bold: true })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 40, line: 260 },
    children: [new TextRun({ text: 'BiteRush – Online Food Ordering & Management System', font: FONT, size: 21, italics: true })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 120, line: 200 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: ORANGE, space: 4 } },
    children: [new TextRun({ text: 'MongoDB Database: biterush', font: FONT, size: 18 })],
  }),
  new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { before: 40, after: 40, line: 230 },
    children: [
      new TextRun({
        text:
          `The BiteRush database is created in MongoDB and holds ${COLLECTIONS.length} collections. ` +
          `Tables 4.1 to 4.${tables.length} show the stored records of every collection. ` +
          'Each table shows a maximum of five records and five fields, so a collection with more fields continues in the next table of the same name. ' +
          'ObjectId values are shortened and password values are masked.',
        font: FONT,
        size: 18,
      }),
    ],
  }),
];

const footerParagraph = new Paragraph({
  alignment: AlignmentType.CENTER,
  children: [
    new TextRun({ text: 'Page ', font: FONT, size: 16 }),
    new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 16 }),
  ],
});

const page = { size: { width: 11906, height: 16838 }, margin: { top: 700, bottom: 700, left: 700, right: 700 } };

const doc = new Document({
  creator: 'BiteRush Project Team',
  title: 'BiteRush – Database Records',
  styles: { default: { document: { run: { font: FONT, size: 20 } } } },
  sections: [
    {
      properties: { page, footers: { default: new Footer({ children: [footerParagraph] }) } },
      children: [...heading, ...blocks.flat()],
    },
  ],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(OUT_DOCX, buf);
  console.log('wrote', path.basename(OUT_DOCX));
  console.log('collections:', COLLECTIONS.length);
  console.log('tables:', tables.length);
  console.log('records per table:', MAX_ROWS);
});
