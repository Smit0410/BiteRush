const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell,
  WidthType, AlignmentType, BorderStyle, Footer, PageNumber, NumberFormat,
  SectionType, TabStopType, LeaderType, PageBreak,
} = require('docx');

const FIG = path.join(__dirname, 'figures');
const PAGE_MAP = fs.existsSync(path.join(__dirname, 'page-map.json'))
  ? JSON.parse(fs.readFileSync(path.join(__dirname, 'page-map.json'), 'utf8'))
  : {};

const FONT = 'Times New Roman';
const CAPTION_FONT = 'Garamond';
const USABLE = 8882;

const p = (text, opts = {}) =>
  new Paragraph({
    alignment: opts.center ? AlignmentType.CENTER : AlignmentType.JUSTIFIED,
    spacing: { line: 360, after: opts.after === undefined ? 40 : opts.after, before: 0 },
    indent: opts.indent === false ? undefined : { firstLine: 567 },
    children: [new TextRun({ text, font: FONT, size: opts.size || 28, italics: !!opts.italic, bold: !!opts.bold })],
  });

const numbered = (text, breakBefore = false) =>
  new Paragraph({
    alignment: AlignmentType.RIGHT,
    spacing: { before: 0, after: 200, line: 360 },
    keepNext: true,
    pageBreakBefore: breakBefore,
    border: { bottom: { style: BorderStyle.SINGLE, size: 18, color: '000000', space: 8 } },
    children: [new TextRun({ text, font: FONT, size: 32, bold: true })],
  });

const H2 = (text) =>
  new Paragraph({
    spacing: { before: 160, after: 80, line: 360 },
    keepNext: true,
    children: [new TextRun({ text, font: FONT, size: 30, bold: true })],
  });

const H3 = (text) =>
  new Paragraph({
    spacing: { before: 140, after: 60, line: 360 },
    keepNext: true,
    children: [new TextRun({ text, font: FONT, size: 28, bold: true })],
  });

const bullets = (items) =>
  items.map((t, i) =>
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { line: 360, after: i === items.length - 1 ? 100 : 20 },
      indent: { left: 567, hanging: 283 },
      children: [new TextRun({ text: `\u25AA  ${t}`, font: FONT, size: 28 })],
    })
  );

const caption = (text, keepWithNext) =>
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 50, after: 50, line: 240 },
    keepNext: !!keepWithNext,
    children: [new TextRun({ text, font: CAPTION_FONT, size: 23, bold: true })],
  });

const spacer = (size = 100) => new Paragraph({ spacing: { after: size }, children: [new TextRun({ text: '', size: 12 })] });

const pageBreak = () => new Paragraph({ children: [new PageBreak()] });

const pageOf = (key) => String(PAGE_MAP[key] || '0');

const tocEntry = (text, page, bold = false, indentLeft = 0) =>
  new Paragraph({
    spacing: { line: 245, after: 0 },
    indent: indentLeft ? { left: indentLeft } : undefined,
    tabStops: [{ type: TabStopType.RIGHT, position: USABLE, leader: LeaderType.DOT }],
    children: [
      new TextRun({ text, font: FONT, size: 22, bold }),
      new TextRun({ text: `\t${page}`, font: FONT, size: 22, bold }),
    ],
  });

const cell = (text, width, header = false, keepNext = false) =>
  new TableCell({
    width: { size: width, type: WidthType.DXA },
    shading: { fill: header ? 'EADDC0' : 'FFFFFF' },
    margins: { top: 25, bottom: 25, left: 80, right: 80 },
    children: [
      new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: { line: 240, after: 0 },
        keepNext,
        children: [new TextRun({ text, font: FONT, size: 19, bold: header })],
      }),
    ],
  });

const tableBlock = (capText, headers, rows, widths) => [
  caption(capText, true),
  new Table({
    width: { size: USABLE, type: WidthType.DXA },
    columnWidths: widths,
    borders: {
      top: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
      bottom: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
      left: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
      right: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
      insideVertical: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
    },
    rows: [
      new TableRow({ tableHeader: true, cantSplit: true, children: headers.map((h, i) => cell(h, widths[i], true, true)) }),
      ...rows.map((r, ri) => new TableRow({ cantSplit: true, children: r.map((c, i) => cell(String(c), widths[i], false, ri < rows.length - 1)) })),
    ],
  }),
  spacer(80),
];

/* --------------------------------------------- database record tables ---- */

// COLLECTIONS is the single field list used by the database tables; it is read
// from build-db-tables.js so the record tables and the field tables always agree.
const DB_SRC = fs.readFileSync(path.join(__dirname, 'build-db-tables.js'), 'utf8');
const DB_START = DB_SRC.indexOf('const COLLECTIONS = [');
const DB_END = DB_SRC.indexOf('\n];', DB_START);
const COLLECTIONS = eval(DB_SRC.slice(DB_START + 'const COLLECTIONS = '.length, DB_END + 3));
const RECORDS = JSON.parse(fs.readFileSync(path.join(__dirname, 'sample-data.json'), 'utf8'));

const REC_SR = 560;
const REC_SIZE = 13;          // 6.5 pt
const REC_FIELDS = 5;
const REC_ORANGE = 'B4691F';
const REC_BORDER = 'D9B98C';
const REC_FIRST = 6;          // first record table number, after Table 3.5

const recCell = (text, width, opts = {}) =>
  new TableCell({
    width: { size: width, type: WidthType.DXA },
    shading: opts.fill ? { fill: opts.fill } : { fill: 'FFFFFF' },
    margins: { top: 16, bottom: 16, left: 55, right: 55 },
    children: [
      new Paragraph({
        alignment: opts.center ? AlignmentType.CENTER : AlignmentType.LEFT,
        spacing: { before: 0, after: 0, line: 200 },
        keepNext: !!opts.keepNext,
        children: [new TextRun({ text, font: FONT, size: REC_SIZE, bold: !!opts.bold, color: opts.color })],
      }),
    ],
  });

const recLine = { style: BorderStyle.SINGLE, size: 4, color: REC_BORDER };
const recBorders = { top: recLine, bottom: recLine, left: recLine, right: recLine, insideHorizontal: recLine, insideVertical: recLine };

// Split every collection's fields into groups of five; each group is one table
// that shows the same five stored records.
let recordTableLast = REC_FIRST - 1;
const recordBlocks = (() => {
  const blocks = [];
  let no = REC_FIRST;
  COLLECTIONS.forEach((c) => {
    const rows = RECORDS[c.collection] || [];
    const groups = Math.ceil(c.fields.length / REC_FIELDS);
    const base = Math.floor(c.fields.length / groups);
    const extra = c.fields.length % groups;
    let at = 0;
    for (let g = 0; g < groups; g++) {
      const take = base + (g < extra ? 1 : 0);
      const fields = c.fields.slice(at, at + take).map((f) => f[0]);
      const cont = at > 0 ? ' (contd.)' : '';
      const colW = Math.floor((USABLE - REC_SR) / fields.length);
      const shown = Math.min(rows.length, 5);

      const header = new TableRow({
        tableHeader: true,
        cantSplit: true,
        children: [
          recCell('Sr. No.', REC_SR, { bold: true, center: true, fill: REC_ORANGE, color: 'FFFFFF', keepNext: true }),
          ...fields.map((f) => recCell(f, colW, { bold: true, fill: REC_ORANGE, color: 'FFFFFF', keepNext: true })),
        ],
      });

      const body = [];
      for (let r = 0; r < shown; r++) {
        const rec = rows[r];
        body.push(new TableRow({
          cantSplit: true,
          children: [
            recCell(String(r + 1), REC_SR, { center: true, keepNext: r < shown - 1 }),
            ...fields.map((f) => recCell(rec[f], colW, { keepNext: r < shown - 1 })),
          ],
        }));
      }
      if (!shown) {
        body.push(new TableRow({
          cantSplit: true,
          children: [
            recCell('—', REC_SR, { center: true }),
            ...fields.map((f, i) => recCell(i === 0 && at === 0 ? 'No records stored in this collection' : '—', colW)),
          ],
        }));
      }

      blocks.push(caption(`Table 3.${no}: ${c.collection} collection records${cont}`, true));
      blocks.push(new Table({
        width: { size: USABLE, type: WidthType.DXA },
        columnWidths: [REC_SR, ...fields.map(() => colW)],
        borders: recBorders,
        rows: [header, ...body],
      }));
      blocks.push(spacer(80));
      at += take;
      recordTableLast = no;
      no++;
    }
  });
  return blocks;
})();

const figureBlock = async (file, capText, widthPt = 350) => {
  const m = await sharp(path.join(FIG, file)).metadata();
  const height = Math.round((widthPt * m.height) / m.width);
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 50, after: 20, line: 240 },
      keepNext: true,
      children: [new ImageRun({ data: fs.readFileSync(path.join(FIG, file)), transformation: { width: widthPt, height }, type: 'png' })],
    }),
    caption(capText),
  ];
};

const buildContent = async () => {

  const cover = [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 }, children: [new TextRun({ text: 'SHREYARTH UNIVERSITY', font: FONT, size: 36, bold: true })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [new TextRun({ text: 'Ahmedabad, Gujarat', font: FONT, size: 26 })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 }, children: [new TextRun({ text: 'A PROJECT REPORT ON', font: FONT, size: 26, bold: true })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 100 }, children: [new TextRun({ text: '“BiteRush – A Multi-Vendor Food Ordering,', font: FONT, size: 36, bold: true })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [new TextRun({ text: 'Delivery and Donation Platform”', font: FONT, size: 36, bold: true })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 }, children: [new TextRun({ text: 'Submitted in partial fulfilment of the requirements for the award of the degree of', font: FONT, size: 24, italics: true })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 }, children: [new TextRun({ text: 'INTEGRATED MASTER OF SCIENCE', font: FONT, size: 28, bold: true })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 }, children: [new TextRun({ text: '(COMPUTER APPLICATIONS & INFORMATION TECHNOLOGY)', font: FONT, size: 26, bold: true })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 }, children: [new TextRun({ text: 'SEMESTER – V', font: FONT, size: 26, bold: true })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 220 }, children: [new TextRun({ text: 'ACADEMIC YEAR 2026 – 2027', font: FONT, size: 24 })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 100 }, children: [new TextRun({ text: 'SUBMITTED BY', font: FONT, size: 22, bold: true })] }),
    ...[
      ['PATEL SMITKUMAR CHETANBHAI', '2402106040'],
      ['PANCHAL DHRUV ALKESHBHAI', '2402106031'],
      ['BHATT PRIYANSHU KAPILBHAI', '2402106003'],
      ['SONI HENIL VIPULBHAI', '2402106052'],
    ].flatMap(([name, en]) => [
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [new TextRun({ text: name, font: FONT, size: 26, bold: true })] }),
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60 }, children: [new TextRun({ text: `Enrolment No.: ${en}`, font: FONT, size: 23 })] }),
    ]),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 140, after: 40 }, children: [new TextRun({ text: 'UNDER THE GUIDANCE OF', font: FONT, size: 22, bold: true })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 160 }, children: [new TextRun({ text: 'Prof. ____________________', font: FONT, size: 26, bold: true })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 30 }, children: [new TextRun({ text: 'DEPARTMENT OF COMPUTER APPLICATIONS & INFORMATION TECHNOLOGY', font: FONT, size: 20, bold: true })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 30 }, children: [new TextRun({ text: 'SHREYARTH UNIVERSITY, AHMEDABAD', font: FONT, size: 20, bold: true })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [new TextRun({ text: 'DECEMBER – 2026', font: FONT, size: 22, bold: true })] }),
  ];

  const noBorder = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const sigCell = (name, first) =>
    new TableCell({
      width: { size: USABLE / 2, type: WidthType.DXA },
      borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder },
      children: [
        new Paragraph({ spacing: { before: first ? 900 : 500, after: 30 }, children: [new TextRun({ text: '____________________', font: FONT, size: 26 })] }),
        new Paragraph({ spacing: { after: 0 }, children: [new TextRun({ text: name, font: FONT, size: 23 })] }),
      ],
    });

  const signatureBlock = new Table({
    width: { size: USABLE, type: WidthType.DXA },
    columnWidths: [USABLE / 2, USABLE / 2],
    borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder, insideHorizontal: noBorder, insideVertical: noBorder },
    rows: [
      new TableRow({ children: [sigCell('Project Guide', true), sigCell('Head of Department', true)] }),
      new TableRow({ children: [sigCell('University Examiner', false), sigCell('', false)] }),
    ],
  });

  const certificate = [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 200, after: 300 }, children: [new TextRun({ text: 'CERTIFICATE', font: FONT, size: 32, bold: true })] }),
    p('This is to certify that the project report entitled “BiteRush – A Multi-Vendor Food Ordering, Delivery and Donation Platform” is the bonafide work carried out by Patel Smitkumar Chetanbhai (2402106040), Panchal Dhruv Alkeshbhai (2402106031), Bhatt Priyanshu Kapilbhai (2402106003) and Soni Henil Vipulbhai (2402106052), students of Integrated Master of Science (Computer Applications & Information Technology), Semester V, at Shreyarth University, Ahmedabad, during the academic year 2026 – 2027.', { indent: false }),
    p('The work has been carried out under my supervision and guidance, and the report is hereby forwarded for evaluation as a part of the Semester V project work.', { indent: false }),
    signatureBlock,
  ];

  const acknowledgement = [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 200, after: 300 }, children: [new TextRun({ text: 'ACKNOWLEDGEMENT', font: FONT, size: 32, bold: true })] }),
    p('We express our sincere gratitude to Shreyarth University and to the Department of Computer Applications & Information Technology for the facilities and academic environment that made this work possible. We are especially thankful to our project guide for the reviews and suggestions on architecture and documentation that shaped this report.', { indent: false }),
    p('We also thank the restaurant owners and delivery partners who explained their daily working to us, and our classmates, who tested early builds of BiteRush and reported the small defects that made it more reliable.'),
    spacer(900),
    new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 40 }, children: [new TextRun({ text: 'Patel Smitkumar · Panchal Dhruv', font: FONT, size: 25, bold: true })] }),
    new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 40 }, children: [new TextRun({ text: 'Bhatt Priyanshu · Soni Henil', font: FONT, size: 25, bold: true })] }),
    new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 0 }, children: [new TextRun({ text: 'Semester V, IMSc (CA & IT)', font: FONT, size: 23 })] }),
  ];

  const tocRows = [
    ['ABSTRACT', 'abstract', 0],
    ['1.  INTRODUCTION', 'ch1', 0],
    ['1.1  Overview of Online Food Ordering', 'ch1.1', 283],
    ['1.2  Objectives of the Project', 'ch1.2', 283],
    ['1.3  Scope of the System', 'ch1.3', 283],
    ['1.4  Team Members and Their Roles', 'ch1.4', 283],
    ['2.  SYSTEM ANALYSIS', 'ch2', 0],
    ['2.1  Study of the Existing System', 'ch2.1', 283],
    ['2.2  The Proposed System', 'ch2.2', 283],
    ['2.3  Feasibility Study', 'ch2.3', 283],
    ['2.4  Software Requirement Specification', 'ch2.4', 283],
    ['2.5  Schedule of Activities', 'ch2.5', 283],
    ['3.  SYSTEM DESIGN', 'ch3', 0],
    ['3.1  System Architecture', 'ch3.1', 283],
    ['3.2  Module Description', 'ch3.2', 283],
    ['3.3  Data Flow Diagrams', 'ch3.3', 283],
    ['3.4  Use Case Diagram', 'ch3.4', 283],
    ['3.5  Entity Relationship Diagram', 'ch3.5', 283],
    ['3.6  Database Design', 'ch3.6', 283],
    ['3.7  User Interface Design', 'ch3.7', 283],
    ['3.8  Security Design', 'ch3.8', 283],
    ['4.  IMPLEMENTATION', 'ch4', 0],
    ['4.1  Technology Stack', 'ch4.1', 283],
    ['4.2  REST API Design', 'ch4.2', 283],
    ['4.3  Authentication and Authorisation', 'ch4.3', 283],
    ['4.4  Order Lifecycle Management', 'ch4.4', 283],
    ['4.5  Demonstration Data and Images', 'ch4.5', 283],
    ['4.6  Interface Implementation', 'ch4.6', 283],
    ['5.  TESTING', 'ch5', 0],
    ['5.1  Testing Strategy', 'ch5.1', 283],
    ['5.2  Test Cases and Results', 'ch5.2', 283],
    ['5.3  Defects and Observations', 'ch5.3', 283],
    ['6.  CONCLUSION AND FUTURE SCOPE', 'ch6', 0],
    ['6.1  Conclusion', 'ch6.1', 283],
    ['6.2  Limitations of the System', 'ch6.2', 283],
    ['6.3  Future Scope', 'ch6.3', 283],
    ['BIBLIOGRAPHY', 'bib', 0],
  ];

  const toc = [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 160, after: 160 }, children: [new TextRun({ text: 'TABLE OF CONTENTS', font: FONT, size: 32, bold: true })] }),
    ...tocRows.map(([text, key, ind]) => tocEntry(text, pageOf(key), ind === 0, ind)),
  ];

  const tableIndex = [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 160, after: 160 }, children: [new TextRun({ text: 'TABLE INDEX', font: FONT, size: 32, bold: true })] }),
    ...[
      ['Table 1.1', 'Team members and their roles', 't1.1'],
      ['Table 2.1', 'Functional requirements of BiteRush', 't2.1'],
      ['Table 2.2', 'Hardware and software requirements', 't2.2'],
      ['Table 2.3', 'Schedule of project activities', 't2.3'],
      ['Table 3.1', 'Module description of the system', 't3.1'],
      ['Table 3.2', 'users collection', 't3.2'],
      ['Table 3.3', 'restaurants collection', 't3.3'],
      ['Table 3.4', 'dishes collection', 't3.4'],
      ['Table 3.5', 'orders collection', 't3.5'],
      ['Table 3.6 – 3.71', 'Stored records of all collections', 't3.6'],
      ['Table 4.1', 'Technology stack of BiteRush', 't4.1'],
      ['Table 4.2', 'Representative REST API endpoints', 't4.2'],
      ['Table 4.3', 'Order status workflow', 't4.3'],
      ['Table 5.1', 'Test cases and results', 't5.1'],
    ].map(([no, name, key]) => tocEntry(`${no}  ${name}`, pageOf(key))),
  ];

  const figureIndex = [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 160, after: 160 }, children: [new TextRun({ text: 'FIGURE INDEX', font: FONT, size: 32, bold: true })] }),
    ...[
      ['Figure 3.1', 'Three-tier architecture of BiteRush', 'f3.1'],
      ['Figure 3.2', 'Data flow diagram – level 0', 'f3.2'],
      ['Figure 3.3', 'Data flow diagram – level 1', 'f3.3'],
      ['Figure 3.4', 'Data flow diagram – level 2 (place order)', 'f3.4'],
      ['Figure 3.5', 'Use case diagram', 'f3.5'],
      ['Figure 3.6', 'Entity relationship diagram', 'f3.6'],
      ['Figure 4.1', 'Home page of BiteRush', 'f4.1'],
    ].map(([no, name, key]) => tocEntry(`${no}  ${name}`, pageOf(key))),
  ];

  const abstract = [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 200, after: 200 }, children: [new TextRun({ text: 'ABSTRACT', font: FONT, size: 32, bold: true })] }),
    new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text: '', size: 24 })] }),
    p('BiteRush is a web-based, multi-vendor food ordering platform that brings several independent kitchens of a city onto one storefront. It is built as a three-tier application: a React 18 single page application, a REST API in Node.js and Express, and a MongoDB database of fourteen collections. One code base serves four roles — customer, restaurant owner, delivery partner and administrator — each with its own screens and with permissions enforced on the server through JSON Web Tokens.', { indent: false, italic: true }),
    p('A customer browses restaurants and dishes, keeps a cart restricted to one kitchen, applies coupons, places an order, follows the eight-state workflow and rates the restaurant afterwards. Owners manage their own menu, orders and analytics; delivery partners record each delivery; administrators approve restaurants and partners and read platform reports. A donation module lets a kitchen list surplus food for an organisation to claim.', { indent: false, italic: true }),
    p('The interface follows a traditional Indian visual language — madder red, saffron, brass and paper cream, with Marcellus and Karla typefaces. The demonstration database holds 26 restaurants, 250 dishes and 109 photographs, each menu image unique within its restaurant. The system was verified with sixty-four automated integration checks and a manual walk-through of all four portals; the results are reported in the testing chapter.', { indent: false, italic: true }),
  ];

  const ch1 = [
    numbered('1.  INTRODUCTION'),
    p('Food ordering has moved from a telephone call to a few taps on a screen. This chapter introduces that domain, states why a multi-vendor platform was chosen as the subject of this project, and sets out its objectives, scope and the roles of the team.', { indent: false }),

    H2('1.1  Overview of Online Food Ordering'),
    p('An online food ordering system connects a customer, a kitchen and a rider through a catalogue of dishes, a basket, an order record and a delivery trail. Once menus became digital a kitchen could serve a whole neighbourhood, and a customer could compare kitchens without telephoning each one. The technical shape of such a system is well understood but not trivial: the catalogue must be searchable, the cart must stay coherent, an order must be written atomically, and its state must move forward through a sequence that both the kitchen and the rider can see.'),
    p('Such a platform must also serve the supplier. An owner needs to publish a menu, close a dish when the kitchen runs out and know what was ordered, which a single-role shopping site cannot demonstrate. Ahmedabad, where this project was developed, has a strong culture of neighbourhood kitchens, which makes the exercise locally meaningful.'),

    H2('1.2  Objectives of the Project'),
    ...bullets([
      'To let multiple independent restaurants publish menus and receive orders on one platform, with strict separation of each kitchen’s data.',
      'To implement secure authentication with hashed passwords and JSON Web Tokens across four roles, with ownership checks on the server.',
      'To provide a complete customer journey — discovery, search, cart, coupon, checkout, tracking and review.',
      'To build owner and administrator portals that expose only the operations those roles need.',
      'To model the order lifecycle as an explicit state machine that can never move backwards.',
      'To present the catalogue in a traditional Indian identity and fill it with realistic demonstration data.',
    ]),

    H2('1.3  Scope of the System'),
    p('The scope covers restaurant discovery, search and filtering, menu browsing, a cart restricted to one restaurant, coupons, address management, order placement with cash-on-delivery or an online payment placeholder, tracking, ratings, favourites, reward points, notifications and a food donation module, together with the owner, delivery and administrator portals. Outside it are payment-gateway integration, live GPS tracking, native applications, automated messaging, recommendation engines and multi-city logistics.'),

    H2('1.4  Team Members and Their Roles'),
    p('The project was carried out by four students of Semester V. Work was divided by layer and by portal, with every member taking part in testing and in reviewing the others’ code.', { indent: false }),
    ...tableBlock('Table 1.1: Team members and their roles',
      ['Name', 'Enrolment No.', 'Responsibility'],
      [
        ['Patel Smitkumar Chetanbhai', '2402106040', 'Backend architecture, schema, authentication, seeders, integration tests'],
        ['Panchal Dhruv Alkeshbhai', '2402106031', 'Customer portal — storefront, search, cart, checkout, tracking'],
        ['Bhatt Priyanshu Kapilbhai', '2402106003', 'Owner and admin portals, order workflow, reports'],
        ['Soni Henil Vipulbhai', '2402106052', 'Visual theme and photography, delivery portal, documentation'],
      ],
      [2500, 1600, 4782]),

  ];

  const ch2 = [
    numbered('2.  SYSTEM ANALYSIS'),
    p('Before designing screens it is necessary to understand how food is ordered today, where that process fails, and what a replacement must therefore do.', { indent: false }),

    H2('2.1  Study of the Existing System'),
    p('Three arrangements were studied at restaurants in Ahmedabad: the traditional one, in which a customer telephones and the order is written on a pad; the aggregator application, whose catalogue is digital but belongs to a third party that charges commission and controls the storefront; and the single restaurant’s own website, which is usually only a catalogue page with a telephone number. The following limitations were recorded.', { indent: false }),
    ...bullets([
      'Paper and telephone orders are not searchable and cannot be audited.',
      'Menus are static, so a finished dish still appears and a price change needs manual editing.',
      'There is no visibility between “order placed” and “food delivered” other than a telephone call.',
      'Aggregator platforms charge commission and control the visual identity of the storefront.',
      'Surplus food at the end of the day is wasted, and ratings are often unverified.',
    ]),

    H2('2.2  The Proposed System'),
    p('BiteRush addresses these limitations with one application serving four roles. A customer gets discovery, search, a cart, coupons, tracking, reviews, favourites and reward points; an owner gets a portal scoped to his own kitchen; a delivery partner records assignments and their status; an administrator approves restaurants, moderates users and reads reports. Integrity is enforced at three levels — schema constraints, ownership checks in controllers and role guards in routes — so that hiding a button in the browser is never what protects the data.'),

    H2('2.3  Feasibility Study'),
    H3('2.3.1  Technical Feasibility'),
    p('The application uses only free, well-documented technology — React 18 with Vite, Node.js with Express, and MongoDB with Mongoose — and runs on an ordinary laptop with 8 GB of memory. Uploads are stored on the local disk through Multer, which is sufficient for a demonstration and would be replaced by object storage in production.'),
    H3('2.3.2  Economic, Operational and Schedule Feasibility'),
    p('Every library in the stack is open source, so development cost is limited to the team’s time, and a small server with a managed database would cost far less than the commission a kitchen pays an aggregator. The users already work with web forms daily, and the owner portal uses the vocabulary a kitchen already uses. The work was planned across the teaching weeks of Semester V and completed within them.'),

    H2('2.4  Software Requirement Specification'),
    H3('2.4.1  Functional Requirements'),
    ...tableBlock('Table 2.1: Functional requirements of BiteRush',
      ['ID', 'Requirement', 'Actor'],
      [
        ['FR-01', 'Register and log in as a customer, owner or delivery partner', 'All'],
        ['FR-02', 'Browse approved restaurants, filter by cuisine, and search dishes', 'Customer'],
        ['FR-03', 'Maintain a cart restricted to one restaurant, with quantity update', 'Customer'],
        ['FR-04', 'Apply a coupon with minimum order, maximum discount and expiry', 'Customer'],
        ['FR-05', 'Place an order against a saved address and track it until delivery', 'Customer'],
        ['FR-06', 'Rate and review a restaurant after delivery, once per order', 'Customer'],
        ['FR-07', 'Create and edit dishes, prices, photographs and availability', 'Owner'],
        ['FR-08', 'Approve or reject restaurants and partners, and block users', 'Admin'],
        ['FR-09', 'List surplus food for donation and let an organisation claim it', 'Owner / NGO'],
        ['FR-10', 'Record delivery status for an assigned order and view earnings', 'Delivery'],
      ],
      [900, 5400, 2582]),

    H3('2.4.2  Non-Functional Requirements'),
    p('Passwords are stored only as bcrypt hashes and every private endpoint verifies a signed token; every action gives visible feedback; the same design tokens are used across all four portals; a menu page renders within two seconds locally; and the database constrains statuses and enforces unique indexes on e-mail, slug, coupon code and the review pair.', { indent: false }),

    H3('2.4.3  Hardware and Software Requirements'),
    ...tableBlock('Table 2.2: Hardware and software requirements',
      ['Component', 'Requirement'],
      [
        ['Processor and memory', 'Intel Core i3 (eighth generation) or equivalent; 8 GB RAM'],
        ['Storage', '2 GB free disk space for source, dependencies and photographs'],
        ['Operating system', 'Windows 10/11, Ubuntu 20.04+ or macOS 12+'],
        ['Runtime and database', 'Node.js 18+, npm 9+, MongoDB 6.0+ on port 27017'],
        ['Browser and tools', 'Chrome, Edge or Firefox; VS Code; Postman; Git'],
      ],
      [2800, 6082]),

    H2('2.5  Schedule of Activities'),
    p('Requirement analysis and design were completed before coding began, and implementation was carried out in increments so that each portal could be tested while the next was being built.', { indent: false }),
    ...tableBlock('Table 2.3: Schedule of project activities',
      ['Activity', 'Start', 'Finish', 'Deliverable'],
      [
        ['Requirement analysis', '04-Aug-2026', '18-Aug-2026', 'Problem statement, requirement list'],
        ['System analysis and design', '19-Aug-2026', '15-Sep-2026', 'SRS, DFD, ER diagram, schema'],
        ['Customer portal', '16-Sep-2026', '05-Oct-2026', 'Storefront, cart, checkout, orders'],
        ['Owner and admin portals', '06-Oct-2026', '12-Nov-2026', 'Menu, approvals, moderation, reports'],
        ['Theme, data and testing', '13-Nov-2026', '06-Dec-2026', 'Theme, 250 dishes, 64 checks, report'],
      ],
      [2600, 2000, 2000, 2282]),
  ];

  const ch3 = [
    numbered('3.  SYSTEM DESIGN'),
    p('This chapter describes how the system is put together: its layering, its modules, the flow of data through it, the actors who use it, the data model and the visual language of the interface.', { indent: false }),

    H2('3.1  System Architecture'),
    p('BiteRush follows a three-tier architecture. The presentation tier is a React single page application built with Vite that reaches the server through one Axios instance. The application tier is an Express server of fourteen route modules, each combining authentication middleware, validation and a Mongoose model. The data tier is a MongoDB database of fourteen collections with a folder of uploaded photographs.', { indent: false }),
    ...(await figureBlock('11-architecture.png', 'Figure 3.1: Three-tier architecture of BiteRush', 315)),
    p('A request passes through a predictable sequence: the origin check admits only the client, the authentication middleware verifies the bearer token and attaches the user, a route guard checks the role, and the controller re-checks ownership of the specific document. Errors are returned as structured JSON so the client can show a meaningful message.'),

    H2('3.2  Module Description'),
    ...tableBlock('Table 3.1: Module description of the system',
      ['Module', 'Responsibility'],
      [
        ['Authentication', 'Registration, login, profile and password change; issues and verifies tokens'],
        ['Restaurant', 'Catalogue, owner’s restaurant, approval and rejection, activation, analytics'],
        ['Dish and Category', 'Menu items with price, photograph, vegetarian flag, spice level, availability'],
        ['Cart', 'One basket per customer, restricted to a single restaurant, with coupons'],
        ['Order', 'Placement, numbering, status transitions with history, cancellation'],
        ['Coupon and Reward', 'Percentage or fixed discounts with limits and expiry; loyalty points'],
        ['Delivery and Review', 'Partner assignment and status; one verified rating per order'],
        ['Notification and Admin', 'In-application messages; dashboard, moderation, approvals, reports'],
      ],
      [2400, 6482]),

    H2('3.3  Data Flow Diagrams'),
    p('Figure 3.2 shows the context level, in which the platform is a single process surrounded by its four external entities and the data stores it maintains. Figure 3.3 decomposes that process into six sub-processes, and Figure 3.4 decomposes the order sub-process one level further, because placing an order is where data integrity matters most.', { indent: false }),
    ...(await figureBlock('12-dfd.png', 'Figure 3.2: Data flow diagram – level 0 (context level)', 305)),
    ...(await figureBlock('12b-dfd1.png', 'Figure 3.3: Data flow diagram – level 1', 315)),
    p('In Figure 3.3 the customer sends credentials to the authentication process and receives a token, reads menus, writes a basket and places an order. The owner and the delivery partner exchange status with the track-and-deliver process, and the administrator’s approvals reach the browse process, which is why a new kitchen stays invisible until approved.'),
    ...(await figureBlock('12c-dfd2.png', 'Figure 3.4: Data flow diagram – level 2 (process 4.0, place order)', 315)),
    p('The level 2 diagram makes the order transaction explicit: the basket is read and validated, the coupon is applied and the totals are computed on the server, the order with its first status entry is written, and only then is the basket cleared and the kitchen notified.'),

    H2('3.4  Use Case Diagram'),
    ...(await figureBlock('13-usecase.png', 'Figure 3.5: Use case diagram', 310)),
    p('A customer registers or logs in, browses and searches menus, manages a cart and coupon, places an order, tracks it and rates the restaurant. An owner manages the menu and its availability and moves orders through preparation to hand-over. A delivery partner accepts assignments and records status, and an administrator approves restaurants and partners, moderates users and reads reports. All four actors pass through authentication first.'),

    H2('3.5  Entity Relationship Diagram'),
    ...(await figureBlock('14-er.png', 'Figure 3.6: Entity relationship diagram', 325)),
    p('A user may own a restaurant, a restaurant serves many dishes, a dish belongs to a category, a user keeps one cart and several addresses, and a cart becomes an order that may be assigned to a partner and later reviewed. An order stores a copy of each item’s name, price and photograph so that later edits do not rewrite history, and the cart carries a unique index on the customer so that no one can hold two baskets.'),

    H2('3.6  Database Design'),
    p('The database is named biterush and holds nineteen collections. The four principal ones are described below; the rest cover addresses, carts, coupons, reviews, delivery partners, donations, claims, notifications, reward transactions, vouchers, referrals, daily deals and categories, and every schema carries createdAt and updatedAt.', { indent: false }),
    H3('3.6.1  users Collection'),
    ...tableBlock('Table 3.2: users collection',
      ['Field', 'Type', 'Constraint / notes'],
      [
        ['name, email, phone', 'String', 'Name required; e-mail unique and lowercase; Indian mobile pattern'],
        ['password', 'String', 'bcrypt hash, minimum six characters, excluded from queries'],
        ['role', 'String', 'customer, restaurant_owner, delivery_partner or admin'],
        ['rewardPoints, isBlocked', 'Number, Boolean', 'Loyalty balance; blocked users cannot log in'],
      ],
      [2700, 1900, 4282]),
    H3('3.6.2  restaurants Collection'),
    ...tableBlock('Table 3.3: restaurants collection',
      ['Field', 'Type', 'Constraint / notes'],
      [
        ['owner', 'ObjectId', 'Required, indexed, references users'],
        ['name, slug', 'String', 'Slug unique, generated from the name'],
        ['cuisineType, address', 'Array, Object', 'Cuisine filters; line1, area, city, pincode'],
        ['isApproved, isActive, avgRating', 'Boolean, Number', 'Approval and activation indexed; rating recomputed on review'],
        ['minOrder, deliveryFee, coverImage', 'Number, String', 'Delivery information and banner photograph'],
      ],
      [2900, 1800, 4182]),
    H3('3.6.3  dishes Collection'),
    ...tableBlock('Table 3.4: dishes collection',
      ['Field', 'Type', 'Constraint / notes'],
      [
        ['restaurant, category', 'ObjectId', 'Restaurant required and indexed; category optional'],
        ['name, description', 'String', 'Name required and trimmed'],
        ['price, discountedPrice', 'Number', 'Price required and non-negative'],
        ['image', 'String', 'Photograph unique within the menu of its restaurant'],
        ['isVeg, isAvailable, spiceLevel', 'Boolean, String', 'Availability hides the dish immediately; mild, medium or spicy'],
      ],
      [2900, 1800, 4182]),
    H3('3.6.4  orders Collection'),
    ...tableBlock('Table 3.5: orders collection',
      ['Field', 'Type', 'Constraint / notes'],
      [
        ['orderNumber', 'String', 'Unique, generated as BR followed by six digits'],
        ['customer, restaurant, deliveryPartner', 'ObjectId', 'Required references; partner assigned on acceptance'],
        ['items', 'Array', 'Dish reference plus a copy of name, price, quantity and image'],
        ['payment, status, statusHistory', 'Object, Array', 'COD or online; eight enumerated states with a history entry each'],
        ['subtotal, deliveryFee, discount, total', 'Number', 'Monetary summary in rupees, computed on the server'],
      ],
      [3000, 1600, 4282]),

    H3('3.6.5  Stored Records of the Collections'),
    p(`Tables 3.${REC_FIRST} to 3.${recordTableLast} show the records held by every collection at the time of the demonstration. Each table shows a maximum of five records and five fields, so a collection with more fields continues in the next table of the same name. ObjectId values are shortened and password values are masked.`, { indent: false }),
    ...recordBlocks,

    H2('3.7  User Interface Design'),
    p('The storefront follows a traditional Indian identity drawn from materials rather than a corporate chart: madder red #4B1416 for primary surfaces, saffron #B4691F for actions, brass gold #C9A227 for hairlines, and cream #FBF5E9 for the page. Display text is set in Marcellus and body text in Karla. Every card is a cream surface with a thin gold border, the hero uses an arched frame around a photograph of a Gujarati thali, and category tiles are arch-topped blocks in block-print colours.'),

    H2('3.8  Security Design'),
    p('Passwords are hashed with bcrypt in a pre-save hook and excluded from queries; login returns a token signed with a server secret and valid for seven days, and every private route verifies it before the controller runs. Each route declares its permitted roles, and each controller re-checks ownership of the document it is about to modify, so an owner cannot edit another kitchen’s dish by guessing its identifier. Request bodies are validated with express-validator and uploads are restricted by type and size.'),
  ];

  const ch4 = [
    numbered('4.  IMPLEMENTATION'),
    p('This chapter describes how the design was realised: the tools used, the shape of the REST interface, the treatment of authentication and of the order workflow, the demonstration data, and the screens a user actually sees.', { indent: false }),

    H2('4.1  Technology Stack'),
    ...tableBlock('Table 4.1: Technology stack of BiteRush',
      ['Layer', 'Technology', 'Purpose'],
      [
        ['Client', 'React 18.2, React Router 6.20', 'Component interface and role-based routing'],
        ['Client', 'Vite 5.0, Tailwind CSS 3.3, Axios 1.6', 'Bundling, design tokens and a single service layer'],
        ['Server', 'Node.js 18, Express 4.18', 'Runtime, routing and middleware'],
        ['Server', 'Mongoose 7.6, MongoDB 6', 'Schema validation and document storage'],
        ['Server', 'bcryptjs, jsonwebtoken, Multer', 'Password hashing, session tokens and image uploads'],
      ],
      [1400, 3400, 4082]),

    H2('4.2  REST API Design'),
    p('The API follows REST conventions: resources are nouns, the method carries the verb, and every response is JSON with a success flag, a message and a payload. Table 4.2 lists representative endpoints; the complete set numbers more than ninety.', { indent: false }),
    ...tableBlock('Table 4.2: Representative REST API endpoints',
      ['Method and path', 'Purpose', 'Access'],
      [
        ['POST /api/auth/register · /login', 'Create an account and obtain a token', 'Public'],
        ['GET /api/restaurants · /:id', 'List approved restaurants; read one with its menu', 'Public'],
        ['PUT /api/restaurants/:id/approve', 'Approve a pending restaurant', 'Admin'],
        ['POST /api/cart/add · /apply-coupon', 'Add a dish (one restaurant) and apply a coupon', 'Customer'],
        ['POST /api/orders', 'Place an order and clear the basket', 'Customer'],
        ['PUT /api/orders/:id/status', 'Advance the order workflow', 'Owner, delivery, admin'],
        ['GET /api/admin/dashboard', 'Platform totals for the dashboard', 'Admin'],
      ],
      [3400, 3900, 1582]),
    p('Errors carry the status that explains them: 401 for a missing or invalid token, 403 for a role that is not permitted, 404 for a missing document, 409 for a conflict such as a cart belonging to another restaurant, and 422 for a validation failure.'),

    H2('4.3  Authentication and Authorisation'),
    p('Registration hashes the password and returns a token, so the user is signed in immediately. Login issues a token carrying the user identifier, and the client keeps only that token and fetches the profile on load, so a stale role in local storage cannot grant access. The protect middleware verifies the token and rejects blocked accounts, restrictTo compares the role with the route’s list, and the controller performs the ownership check a route cannot express.'),

    H2('4.4  Order Lifecycle Management'),
    p('An order is the central object of the platform, so its state is modelled explicitly. Each transition is written into the status history with a timestamp, giving the customer, the kitchen and the administrator the same record. Table 4.3 lists the states and the role that may set each one.', { indent: false }),
    ...tableBlock('Table 4.3: Order status workflow',
      ['Status', 'Meaning', 'Set by'],
      [
        ['pending', 'Placed and waiting for the restaurant', 'Customer'],
        ['confirmed', 'Accepted by the restaurant', 'Restaurant owner'],
        ['preparing', 'Food is being cooked', 'Restaurant owner'],
        ['ready', 'Packed and waiting for a rider', 'Restaurant owner'],
        ['picked_up', 'Collected by the delivery partner', 'Delivery partner'],
        ['on_the_way', 'Rider is travelling to the customer', 'Delivery partner'],
        ['delivered', 'Handed over; reward points credited', 'Delivery partner or owner'],
        ['cancelled', 'Cancelled before acceptance, or by an administrator', 'Customer, admin'],
      ],
      [2000, 4500, 2382]),
    p('Placing an order is one server operation: the basket is read, its contents and coupon are copied into the order, totals are recomputed on the server rather than trusted from the client, an order number is generated, the first history entry is written and the basket is emptied. A later price change therefore cannot alter an existing order, and cancellation is allowed only while the order is pending.'),

    H2('4.5  Demonstration Data and Images'),
    p('The seeder creates twenty-six restaurants across thirteen categories — Gujarati, South Indian, Punjabi, biryani, pizza, burger, Chinese, street food, desserts, beverages, momo, sandwich, salad, breakfast, rolls and pasta — with two hundred and fifty dishes. The image catalogue was expanded to one hundred and nine photographs, forty-six from a public food API and eight generated for categories with no suitable picture. The seeder enforces two rules — no photograph repeats inside a menu, and no banner repeats another banner or one of its own dishes.'),

    H2('4.6  Interface Implementation'),
    p('The screen below was captured from the running application: the storefront with its madder hero, arched photograph of a Gujarati thali and arch-topped category tiles. The owner and administrator dashboards use the same design tokens and are described in Section 4.1.', { indent: false }),
    ...(await figureBlock('01-home.png', 'Figure 4.1: Home page of BiteRush', 340)),
  ];

  const ch5 = [
    numbered('5.  TESTING'),
    p('Testing a four-role application is largely a matter of proving that the boundaries between roles hold.', { indent: false }),

    H2('5.1  Testing Strategy'),
    p('Unit checks exercised token generation, price computation, coupon validation and status rules. Integration testing used server/test_demo.js, which signs in as each role and calls the live API, asserting the status code and the shape of sixty-four responses. System testing was a manual walk-through of the four portals, and acceptance testing asked classmates to complete a task each — place an order, close a dish, approve a restaurant — without help. The script proved the most useful: a failing check prints the endpoint, the expected and actual status and the response body.'),

    H2('5.2  Test Cases and Results'),
    ...tableBlock('Table 5.1: Test cases and results',
      ['ID', 'Test case', 'Expected result', 'Status'],
      [
        ['TC-01', 'Register with a duplicate e-mail address', 'Rejected with a validation message', 'Pass'],
        ['TC-02', 'Administrative endpoint called with a customer token', '403 Forbidden', 'Pass'],
        ['TC-03', 'List restaurants as a visitor', 'Only approved and active restaurants returned', 'Pass'],
        ['TC-04', 'Add a dish from a second restaurant to a full cart', '409 Conflict; basket unchanged', 'Pass'],
        ['TC-05', 'Apply an expired coupon', 'Rejected with an explanatory message', 'Pass'],
        ['TC-06', 'Place an order with a valid address', 'Order numbered; cart cleared', 'Pass'],
        ['TC-07', 'Change a price after an order is placed', 'The order keeps its original amount', 'Pass'],
        ['TC-08', 'Owner edits a dish of another restaurant', '404 Not Found; no modification', 'Pass'],
        ['TC-09', 'Review the same restaurant twice', 'Second review rejected by the unique index', 'Pass'],
        ['TC-10', 'Admin approves a pending restaurant', 'Restaurant appears on the storefront', 'Pass'],
      ],
      [900, 3600, 3300, 1082]),
    p('The automated suite reported sixty-four of sixty-four checks passing on the final run, and the production build of the client completed without error. Both were re-executed after the demonstration data was reseeded.'),

    H2('5.3  Defects and Observations'),
    p('Testing found defects that would have been visible in a demonstration, and each was corrected.', { indent: false }),
    ...bullets([
      'A restaurant could be missing from its owner’s dashboard; a route scoped to the token now supplies /restaurants/mine.',
      'A newly registered restaurant was visible before approval; the public query now requires approval and activation.',
      'Cart totals disagreed with order totals; all monetary values are now computed on the server.',
      'The same photograph appeared for several dishes in a menu, and a banner could repeat one of its own dishes; images are now unique per menu, with covers chosen after the menu.',
    ]),
    p('Some behaviour issues were recorded rather than corrected. Adding a dish from another restaurant is refused by the server but shows no message, so the button appears dead; the cart page repeats its “Order Summary” heading and checkout button; and the owner analytics and administrative fulfilment breakdown still display placeholder figures while every other number is computed from the database. These are the first items for future work.'),
  ];

  const ch6 = [
    numbered('6.  CONCLUSION AND FUTURE SCOPE'),
    H2('6.1  Conclusion'),
    p('BiteRush is a working application. Twenty-six kitchens, two hundred and fifty dishes and more than forty accounts are served through an Express API of more than ninety endpoints to a React application of forty-five routes across four portals. A customer can complete the journey from discovery to a delivered order and a rating, an owner can run a kitchen through a portal scoped to his own data, an administrator can approve, moderate and report, and a delivery partner can record each delivery.'),
    p('The decisions that mattered most were structural: treating the order status as an explicit workflow with a history at every transition, computing monetary values on the server, and re-checking ownership in the controller rather than only in the route guard.'),

    H2('6.2  Limitations of the System'),
    ...bullets([
      'Online payment is a placeholder; cash on delivery is the only completed method.',
      'Rider location is not tracked and delivery time is an estimate supplied by the restaurant.',
      'Owner analytics and the administrative fulfilment breakdown still show fixed figures.',
    ]),

    H2('6.3  Future Scope'),
    ...bullets([
      'Payment-gateway integration with webhook-driven status and refunds.',
      'A recommendation engine driven by each customer’s order history.',
      'Native mobile applications for customers and riders, reusing the same REST API.',
    ]),
  ];

  const bib = [
    numbered('BIBLIOGRAPHY', true),
    p('Book References:', { indent: false, bold: true, after: 40 }),
    ...['[1]  William Stallings, “Cryptography and Network Security: Principles and Practices”, Pearson Education, Third Edition.',
      '[2]  Ian Sommerville, “Software Engineering”, Pearson Education, Tenth Edition.',
      '[3]  Elmasri and Navathe, “Fundamentals of Database Systems”, Pearson Education, Seventh Edition.',
      '[4]  Roger S. Pressman, “Software Engineering: A Practitioner’s Approach”, McGraw-Hill, Eighth Edition.'].map(t =>
      new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { line: 360, after: 60 }, indent: { left: 567, hanging: 567 }, children: [new TextRun({ text: t, font: FONT, size: 28 })] })),
    spacer(100),
    p('Web References:', { indent: false, bold: true, after: 40 }),
    ...['[1]  “React Documentation”, https://react.dev',
      '[2]  “Express – Node.js web application framework”, https://expressjs.com',
      '[3]  “Mongoose ODM Documentation”, https://mongoosejs.com/docs',
      '[4]  “MongoDB Manual”, https://www.mongodb.com/docs/manual',
      '[5]  “JSON Web Token Introduction”, https://jwt.io/introduction',
      '[6]  “Tailwind CSS Documentation”, https://tailwindcss.com/docs'].map(t =>
      new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { line: 360, after: 60 }, indent: { left: 567, hanging: 567 }, children: [new TextRun({ text: t, font: FONT, size: 28, italics: true })] })),
  ];

  return { cover, certificate, acknowledgement, toc, tableIndex, figureIndex, abstract, ch1, ch2, ch3, ch4, ch5, ch6, bib };
};

(async () => {
  const c = await buildContent();
  const pageSize = { width: 11906, height: 16838 };
  const margin = { top: 1440, right: 864, bottom: 1656, left: 2160, header: 720, footer: 900 };

  const emptyFooter = new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '', size: 24 })] })] });
  const numFooter = new Footer({
    children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 24 })] })],
  });

  const doc = new Document({
    creator: 'Patel Smitkumar, Panchal Dhruv, Bhatt Priyanshu, Soni Henil',
    title: 'BiteRush – A Multi-Vendor Food Ordering, Delivery and Donation Platform',
    description: 'Semester V project report, IMSc (CA & IT), Shreyarth University',
    styles: { default: { document: { run: { font: FONT, size: 28 }, paragraph: { spacing: { line: 360 } } } } },
    sections: [
      {
        properties: { page: { size: pageSize, margin, pageNumbers: { start: 1, formatType: NumberFormat.UPPER_ROMAN } } },
        footers: { default: emptyFooter },
        children: [...c.cover],
      },
      {
        properties: { type: SectionType.NEXT_PAGE, page: { size: pageSize, margin } },
        footers: { default: numFooter },
        children: [
          ...c.certificate,
          pageBreak(),
          ...c.acknowledgement,
          pageBreak(),
          ...c.toc,
          pageBreak(),
          ...c.tableIndex,
          pageBreak(),
          ...c.figureIndex,
        ],
      },
      {
        properties: { type: SectionType.NEXT_PAGE, page: { size: pageSize, margin, pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } } },
        footers: { default: numFooter },
        children: [
          ...c.abstract,
          pageBreak(),
          ...c.ch1,
          pageBreak(),
          ...c.ch2,
          pageBreak(),
          ...c.ch3,
          pageBreak(),
          ...c.ch4,
          pageBreak(),
          ...c.ch5,
          pageBreak(),
          ...c.ch6,
          ...c.bib,
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(path.join(__dirname, 'BiteRush-Project-Report.docx'), buffer);
  console.log('written', (buffer.length / 1024).toFixed(0) + ' KB');
})();
