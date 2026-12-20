const path = require('path');
const sharp = require('sharp');

const OUT = path.join(__dirname, 'figures');
const INK = '#2B1A14';
const MAROON = '#4B1416';
const GOLD = '#B4691F';
const CREAM = '#FBF5E9';
const FONT = "font-family='Segoe UI, Arial, Helvetica, sans-serif'";

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const label = (x, y, text, opts = {}) =>
  `<text x="${x}" y="${y}" text-anchor="${opts.anchor || 'middle'}" ${FONT} font-size="${opts.size || 13}" font-weight="${opts.bold ? 600 : 400}" fill="${opts.color || INK}">${esc(text)}</text>`;

const proc = (cx, cy, rx, ry, no, lines) => {
  const startY = cy - ((lines.length - 1) * 15) / 2 + 5;
  return (
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#FFF7E8" stroke="${MAROON}" stroke-width="2.2"/>` +
    `<text x="${cx}" y="${cy - ry + 19}" text-anchor="middle" ${FONT} font-size="13.5" font-weight="700" fill="${GOLD}">${esc(no)}</text>` +
    lines.map((l, i) => label(cx, startY + i * 15, l, { size: 12.8, bold: true })).join('')
  );
};

const entity = (x, y, text) =>
  `<rect x="${x}" y="${y}" width="185" height="76" rx="10" fill="${CREAM}" stroke="${MAROON}" stroke-width="2"/>` +
  label(x + 92, y + 33, text, { size: 14.5, bold: true }) +
  label(x + 92, y + 55, 'external entity', { size: 11, color: '#6B5347' });

const store = (x, y, wd, name) =>
  `<path d="M${x},${y} h${wd} a13,13 0 0 1 0,26 h-${wd} a13,13 0 0 1 0,-26 z" fill="#FFFFFF" stroke="${GOLD}" stroke-width="2"/><line x1="${x + 34}" y1="${y}" x2="${x + 34}" y2="${y + 26}" stroke="${GOLD}" stroke-width="2"/>` +
  label(x + 34 + (wd - 34) / 2, y + 18, name, { size: 12 });

const defs = `<defs>
  <marker id="a1" markerWidth="10" markerHeight="8" refX="9" refY="4" orient="auto"><path d="M0,0 L10,4 L0,8 z" fill="${MAROON}"/></marker>
  <marker id="a2" markerWidth="10" markerHeight="8" refX="9" refY="4" orient="auto"><path d="M0,0 L10,4 L0,8 z" fill="${GOLD}"/></marker>
</defs>`;

const flow = (d, gold) =>
  `<path d="${d}" fill="none" stroke="${gold ? GOLD : MAROON}" stroke-width="1.7" marker-end="url(#${gold ? 'a2' : 'a1'})"/>`;

const svg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${defs}<rect width="${w}" height="${h}" fill="#FFFFFF"/>${body}</svg>`;

/* ---------------- DFD level 1 ---------------- */
const dfd1 = () => {
  const w = 1580, h = 1000;
  let s = label(w / 2, 38, 'Data Flow Diagram — Level 1', { size: 21, bold: true, color: MAROON });

  s += entity(50, 262, 'Customer');
  s += entity(50, 640, 'Restaurant Owner');
  s += entity(50, 888, 'Delivery Partner');
  s += entity(1252, 470, 'Administrator');

  s += proc(520, 130, 150, 50, '1.0', ['Authentication', '& Profile']);
  s += proc(520, 290, 150, 50, '2.0', ['Browse & Search', 'Restaurants, Dishes']);
  s += proc(520, 450, 150, 50, '3.0', ['Manage Cart', '& Apply Coupon']);
  s += proc(520, 610, 150, 50, '4.0', ['Place Order']);
  s += proc(520, 770, 150, 50, '5.0', ['Track Order &', 'Delivery']);
  s += proc(1300, 315, 115, 50, '6.0', ['Approve,', 'Moderate', '& Report']);

  s += store(860, 105, 300, 'D1  users');
  s += store(860, 265, 300, 'D2  restaurants & dishes');
  s += store(860, 425, 300, 'D3  carts');
  s += store(860, 585, 300, 'D4  orders');
  s += store(860, 745, 300, 'D5  coupons & rewards');

  // customer
  s += flow('M238,272 L368,160');
  s += label(292, 198, 'login', { color: GOLD, size: 12 });
  s += flow('M368,188 L238,300');
  s += label(300, 258, 'token', { color: GOLD, size: 12 });
  s += flow('M238,305 L368,296');
  s += label(300, 288, 'search', { color: GOLD, size: 12 });
  s += flow('M238,332 L372,436');
  s += label(292, 396, 'add dish', { color: GOLD, size: 12 });
  s += flow('M238,358 L378,588');
  s += label(296, 486, 'checkout', { color: GOLD, size: 12 });

  // owner
  s += flow('M238,682 L378,760');
  s += label(300, 736, 'status', { color: GOLD, size: 12 });

  // delivery partner
  s += flow('M238,908 L378,800');
  s += label(300, 872, 'assignment', { color: GOLD, size: 12 });
  s += flow('M378,824 L238,932');
  s += label(330, 900, 'delivery update', { color: GOLD, size: 11.5, anchor: 'start' });

  // admin
  s += flow('M1300,468 L1300,372');
  s += label(1268, 424, 'approve', { color: GOLD, size: 12, anchor: 'end' });
  s += flow('M1332,372 L1332,468');
  s += label(1340, 424, 'reports', { color: GOLD, size: 12, anchor: 'start' });
  s += flow('M1192,332 L672,306');
  s += label(940, 352, 'approved restaurants become visible', { color: GOLD, size: 11.5 });

  // internal
  s += flow('M520,660 L520,718');
  s += label(556, 692, 'new order', { color: GOLD, size: 12, anchor: 'start' });

  // stores
  s += flow('M670,130 L854,130', true);
  s += flow('M670,282 L854,282', true);
  s += flow('M854,296 L670,296', true);
  s += flow('M670,450 L854,450', true);
  s += flow('M670,610 L854,610', true);
  s += flow('M604,656 C690,712 780,736 854,752', true);

  return svg(w, h, s);
};

/* ---------------- DFD level 2 ---------------- */
const dfd2 = () => {
  const w = 1420, h = 770;
  let s = label(w / 2, 38, 'Data Flow Diagram — Level 2 (Process 4.0, Place Order)', { size: 20, bold: true, color: MAROON });

  s += entity(50, 265, 'Customer');
  s += entity(1180, 265, 'Restaurant Owner');

  s += proc(400, 170, 150, 52, '4.1', ['Read Cart', '& Validate Items']);
  s += proc(760, 170, 150, 52, '4.2', ['Apply Coupon &', 'Compute Totals']);
  s += proc(400, 430, 150, 52, '4.3', ['Create Order &', 'Status History']);
  s += proc(760, 430, 150, 52, '4.4', ['Clear Cart &', 'Notify Kitchen']);

  s += store(230, 625, 260, 'D3  carts');
  s += store(550, 625, 260, 'D4  orders');
  s += store(870, 625, 260, 'D5  coupons');

  s += flow('M236,285 L262,215');
  s += label(220, 248, 'place order', { color: GOLD, size: 12 });
  s += flow('M550,170 L606,170');
  s += label(578, 158, 'items', { color: GOLD, size: 11.5 });
  s += flow('M400,222 L400,378');
  s += label(360, 300, 'valid cart', { color: GOLD, size: 11.5, anchor: 'end' });
  s += flow('M700,214 C640,250 600,320 560,400');
  s += label(632, 300, 'totals', { color: GOLD, size: 11.5 });
  s += flow('M866,205 C946,300 986,440 990,621');
  s += label(1010, 300, 'coupon rules', { color: GOLD, size: 11.5, anchor: 'start' });
  s += flow('M760,222 L760,378');
  s += flow('M550,430 L606,430');
  s += label(578, 418, 'order', { color: GOLD, size: 11.5 });
  s += flow('M430,482 L400,621');
  s += label(392, 560, 'write', { color: GOLD, size: 11.5, anchor: 'end' });
  s += flow('M520,480 C556,548 546,590 524,621');
  s += flow('M700,482 L560,621');
  s += label(612, 566, 'clear', { color: GOLD, size: 11.5 });
  s += flow('M880,430 L930,621');
  s += flow('M910,408 L1178,336');
  s += label(1074, 392, 'new order', { color: GOLD, size: 11.5 });

  s += label(w / 2, 726, 'The cart (D3) is emptied only after the order document has been written successfully to D4.', { size: 12, color: '#6B5347' });
  return svg(w, h, s);
};

(async () => {
  for (const [name, markup] of [['12b-dfd1.png', dfd1()], ['12c-dfd2.png', dfd2()]]) {
    await sharp(Buffer.from(markup)).png().toFile(path.join(OUT, name));
    console.log('wrote', name);
  }
})();
