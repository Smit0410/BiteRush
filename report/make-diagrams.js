const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const OUT = path.join(__dirname, 'figures');
const INK = '#2B1A14';
const MAROON = '#4B1416';
const GOLD = '#B4691F';
const CREAM = '#FBF5E9';
const PAPER = '#FFFFFF';
const FONT = "font-family='Segoe UI, Arial, Helvetica, sans-serif'";

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const box = (x, y, w, h, text, opts = {}) => {
  const fill = opts.fill || CREAM;
  const stroke = opts.stroke || MAROON;
  const sw = opts.sw || 2;
  const lines = Array.isArray(text) ? text : [text];
  const size = opts.size || 15;
  const bold = opts.bold === false ? '' : 'font-weight="600"';
  const startY = y + h / 2 - ((lines.length - 1) * (size + 5)) / 2 + size / 3;
  const body = lines
    .map((l, i) => `<text x="${x + w / 2}" y="${startY + i * (size + 5)}" text-anchor="middle" ${FONT} font-size="${size}" ${bold} fill="${opts.color || INK}">${esc(l)}</text>`)
    .join('');
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${opts.rx || 12}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>${body}`;
};

const label = (x, y, text, opts = {}) =>
  `<text x="${x}" y="${y}" text-anchor="${opts.anchor || 'middle'}" ${FONT} font-size="${opts.size || 14}" font-weight="${opts.bold ? 600 : 400}" fill="${opts.color || INK}">${esc(text)}</text>`;

const arrow = (d, opts = {}) =>
  `<path d="${d}" fill="none" stroke="${opts.color || MAROON}" stroke-width="${opts.sw || 2}" marker-end="url(#${opts.marker || 'arrow'})" ${opts.dash ? 'stroke-dasharray="7 5"' : ''}/>`;

const defs = `<defs>
  <marker id="arrow" markerWidth="11" markerHeight="9" refX="10" refY="4.5" orient="auto"><path d="M0,0 L11,4.5 L0,9 z" fill="${MAROON}"/></marker>
  <marker id="arrowGold" markerWidth="11" markerHeight="9" refX="10" refY="4.5" orient="auto"><path d="M0,0 L11,4.5 L0,9 z" fill="${GOLD}"/></marker>
</defs>`;

const svg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${defs}<rect width="${w}" height="${h}" fill="${PAPER}"/>${body}</svg>`;

/* ---------------- 1. System architecture ---------------- */
const architecture = () => {
  const w = 1500, h = 950;
  let s = label(w / 2, 48, 'Three-Tier Architecture of BiteRush', { size: 22, bold: true, color: MAROON });

  s += `<rect x="40" y="80" width="${w - 80}" height="200" rx="16" fill="#FFFFFF" stroke="#E4CFA6" stroke-width="2"/>`;
  s += label(70, 112, 'PRESENTATION TIER', { size: 13, bold: true, color: GOLD, anchor: 'start' });
  s += box(90, 130, 300, 120, ['Customer Web App', '(React 18 + Vite)', 'Browse · Cart · Track'], { size: 15 });
  s += box(410, 130, 300, 120, ['Restaurant Partner Portal', '(React 18 + Vite)', 'Menu · Orders · Analytics'], { size: 15 });
  s += box(730, 130, 300, 120, ['Admin Portal', '(React 18 + Vite)', 'Approvals · Users · Reports'], { size: 15 });
  s += box(1050, 130, 360, 120, ['Delivery Partner Portal', '(React 18 + Vite)', 'Assignments · Earnings'], { size: 15 });
  s += label(w / 2, 306, 'Single Page Application on port 5173 · Axios service layer · React Router · Tailwind CSS', { size: 13, color: '#6B5347' });

  s += `<rect x="40" y="340" width="${w - 80}" height="330" rx="16" fill="#FFFFFF" stroke="#E4CFA6" stroke-width="2"/>`;
  s += label(70, 372, 'APPLICATION TIER', { size: 13, bold: true, color: GOLD, anchor: 'start' });
  s += box(180, 388, 1140, 66, ['Node.js + Express REST API  ·  port 5000', 'JWT authentication middleware · express-validator · Multer file uploads · CORS · Morgan logging'], { size: 16 });
  const mods = ['auth', 'user', 'restaurant', 'dish', 'category', 'cart', 'coupon', 'order', 'review', 'delivery', 'donation', 'reward', 'notification', 'admin'];
  mods.forEach((m, i) => {
    const bx = 180 + (i % 7) * 165;
    const by = 482 + Math.floor(i / 7) * 76;
    s += box(bx, by, 145, 54, [`${m}Routes`], { size: 13, rx: 8, fill: '#FFF7E8', stroke: GOLD, sw: 1.6 });
  });
  s += label(w / 2, 628, '14 route modules · 90+ REST endpoints · role based access control (customer · restaurant_owner · delivery_partner · admin)', { size: 13, color: '#6B5347' });

  s += `<rect x="40" y="700" width="${w - 80}" height="200" rx="16" fill="#FFFFFF" stroke="#E4CFA6" stroke-width="2"/>`;
  s += label(70, 732, 'DATA TIER', { size: 13, bold: true, color: GOLD, anchor: 'start' });
  s += box(120, 750, 460, 120, ['MongoDB  —  database: biterush', '14 collections · Mongoose 7 ODM', 'users · restaurants · dishes · orders · carts · coupons'], { size: 15 });
  s += box(620, 750, 340, 120, ['Local File Store', 'server/uploads/demo', '109 dish & cover photographs'], { size: 15 });
  s += box(1000, 750, 400, 120, ['BCrypt Password Hashing', 'JWT session tokens (7 days)', 'No plain-text credentials stored'], { size: 15 });

  s += arrow('M120,252 L120,336', {});
  s += arrow('M180,336 L180,252', { marker: 'arrowGold' });
  s += label(1020, 322, 'JSON over HTTP  ·  REST  ·  Bearer token', { size: 13, color: GOLD });
  s += arrow('M120,672 L120,698', {});
  s += arrow('M180,698 L180,672', { marker: 'arrowGold' });
  s += label(1020, 690, 'Mongoose queries  ·  aggregation pipelines', { size: 13, color: GOLD });
  return svg(w, h, s);
};

/* ---------------- 2. DFD level 0 ---------------- */
const dfd = () => {
  const w = 1500, h = 900;
  let s = label(w / 2, 46, 'Data Flow Diagram — Level 0 (Context Level)', { size: 22, bold: true, color: MAROON });

  s += box(560, 340, 380, 200, ['0', 'BiteRush Food Ordering', '& Donation Platform'], { size: 20, rx: 99, fill: '#FFF7E8', sw: 2.5 });

  s += box(70, 130, 250, 90, ['Customer'], { size: 17 });
  s += box(70, 380, 250, 90, ['Restaurant Owner'], { size: 17 });
  s += box(70, 640, 250, 90, ['Delivery Partner'], { size: 17 });
  s += box(1180, 380, 250, 90, ['Administrator'], { size: 17 });

  const store = (x, y, wd, name) =>
    `<path d="M${x},${y} h${wd} a14,14 0 0 1 0,28 h-${wd} a14,14 0 0 1 0,-28 z" fill="#FFFFFF" stroke="${GOLD}" stroke-width="2"/><line x1="${x + 40}" y1="${y}" x2="${x + 40}" y2="${y + 28}" stroke="${GOLD}" stroke-width="2"/>` +
    label(x + 40 + (wd - 40) / 2, y + 19, name, { size: 12.5 });

  s += store(520, 620, 470, 'D1  users  (customers, owners, partners, admin)');
  s += store(520, 690, 470, 'D2  restaurants & dishes  (26 kitchens, 250 items)');
  s += store(520, 760, 470, 'D3  orders & carts  (16 orders, live baskets)');
  s += store(520, 830, 470, 'D4  coupons, reviews, rewards  (offers, points)');

  s += arrow('M322,168 C450,168 470,300 545,330', {});
  s += label(420, 208, 'browse, cart, order', { size: 13, color: GOLD });
  s += arrow('M545,392 C470,392 452,252 322,222', { marker: 'arrowGold' });
  s += label(420, 264, 'menu, order status', { size: 13, color: GOLD });

  s += arrow('M322,424 L540,424', {});
  s += label(430, 412, 'menu & price updates', { size: 13, color: GOLD });
  s += arrow('M540,456 L322,456', { marker: 'arrowGold' });
  s += label(430, 482, 'incoming orders', { size: 13, color: GOLD });

  s += arrow('M322,676 C430,676 470,600 545,540', {});
  s += label(430, 640, 'accept, deliver, earn', { size: 13, color: GOLD });
  s += arrow('M545,548 C470,640 430,700 322,700', { marker: 'arrowGold' });

  s += arrow('M1180,424 L940,424', {});
  s += label(1060, 412, 'approvals, blocks', { size: 13, color: GOLD });
  s += arrow('M940,456 L1180,456', { marker: 'arrowGold' });
  s += label(1060, 482, 'platform reports', { size: 13, color: GOLD });

  s += arrow('M650,540 L650,614', {});
  s += arrow('M870,614 L870,540', { marker: 'arrowGold' });
  s += label(770, 580, 'read / write', { size: 13, color: GOLD });
  return svg(w, h, s);
};

/* ---------------- 3. Use case diagram ---------------- */
const usecase = () => {
  const w = 1500, h = 960;
  let s = label(w / 2, 44, 'Use Case Diagram', { size: 22, bold: true, color: MAROON });
  s += `<rect x="205" y="72" width="1090" height="800" rx="18" fill="#FFFFFF" stroke="${MAROON}" stroke-width="2" stroke-dasharray="10 6"/>`;
  s += label(750, 100, 'BiteRush Platform', { size: 16, bold: true, color: MAROON });

  const actor = (x, y, name, fill) =>
    `<circle cx="${x}" cy="${y - 34}" r="16" fill="${fill}" stroke="${MAROON}" stroke-width="2"/>
      <path d="M${x},${y - 18} L${x},${y + 22} M${x - 26},${y - 2} L${x + 26},${y - 2} M${x},${y + 22} L${x - 22},${y + 60} M${x},${y + 22} L${x + 22},${y + 60}" stroke="${MAROON}" stroke-width="2" fill="none"/>
      ${label(x, y + 88, name, { size: 15, bold: true })}`;

  const uc = (cx, cy, text) => {
    const parts = Array.isArray(text) ? text : [text];
    const startY = cy - ((parts.length - 1) * 17) / 2 + 5;
    return `<ellipse cx="${cx}" cy="${cy}" rx="158" ry="45" fill="${CREAM}" stroke="${GOLD}" stroke-width="2"/>` +
      parts.map((p, i) => label(cx, startY + i * 17, p, { size: 13.5 })).join('');
  };

  s += actor(120, 360, 'Customer', '#F6E3C9');
  s += actor(120, 730, 'Restaurant Owner', '#F6E3C9');
  s += actor(1380, 360, 'Delivery Partner', '#EFE0CF');
  s += actor(1380, 730, 'Administrator', '#EFE0CF');

  s += uc(440, 165, ['Register / Login', '(JWT session)']);
  s += uc(440, 275, ['Browse, Search', '& Filter Menus']);
  s += uc(440, 385, ['Manage Cart &', 'Apply Coupon']);
  s += uc(440, 495, ['Place Order', '(COD / online)']);
  s += uc(440, 605, ['Track Order &', 'Rate Restaurant']);

  s += uc(760, 730, ['Manage Menu &', 'Availability']);
  s += uc(760, 840, ['Update Order Status', '(8-state workflow)']);

  s += uc(1060, 165, ['Accept Assigned', 'Deliveries']);
  s += uc(1060, 275, ['Update Delivery', 'Status']);
  s += uc(1060, 385, ['View Earnings', '& History']);

  s += uc(1060, 520, ['Approve Restaurants', '& Delivery Partners']);
  s += uc(1060, 630, ['Manage Users, Dishes', '& Categories']);
  s += uc(1060, 740, ['Reports &', 'Platform Settings']);

  const link = (x1, y1, x2, y2) =>
    `<path d="M${x1},${y1} L${x2},${y2}" stroke="${MAROON}" stroke-width="1.5" fill="none"/>`;

  [165, 275, 385, 495, 605].forEach((y) => { s += link(168, 360, 282, y); });
  [730, 840].forEach((y) => { s += link(168, 730, 602, y); });
  [165, 275, 385].forEach((y) => { s += link(1332, 360, 1218, y); });
  [520, 630, 740].forEach((y) => { s += link(1332, 730, 1218, y); });

  s += label(750, 906, 'Every actor first authenticates through Register / Login and receives a JWT session token.', { size: 12.5, color: '#6B5347' });
  return svg(w, h, s);
};

/* ---------------- 4. ER diagram ---------------- */
const er = () => {
  const w = 1600, h = 1120;
  let s = label(w / 2, 44, 'Entity Relationship Diagram', { size: 22, bold: true, color: MAROON });

  const entity = (x, y, wd, title, attrs) => {
    const rowH = 26;
    const hh = 40 + attrs.length * rowH + 12;
    let out = `<rect x="${x}" y="${y}" width="${wd}" height="${hh}" rx="10" fill="#FFFFFF" stroke="${MAROON}" stroke-width="2"/>`;
    out += `<path d="M${x},${y + 40} h${wd}" stroke="${MAROON}" stroke-width="2"/>`;
    out += `<rect x="${x}" y="${y}" width="${wd}" height="40" rx="10" fill="${MAROON}"/>`;
    out += `<rect x="${x}" y="${y + 26}" width="${wd}" height="14" fill="${MAROON}"/>`;
    out += label(x + wd / 2, y + 27, title, { size: 15, bold: true, color: '#FBF5E9' });
    attrs.forEach((a, i) => {
      const isKey = a.startsWith('*');
      const txt = isKey ? a.slice(1) : a;
      out += label(x + 14, y + 66 + i * rowH, (isKey ? '\u25CF ' : '\u25CB ') + txt, { size: 12.5, anchor: 'start', bold: isKey, color: isKey ? MAROON : INK });
    });
    return out;
  };

  s += entity(60, 90, 300, 'User', ['_id (PK)', 'name', 'email (unique)', 'password (bcrypt)', 'phone', 'role', 'rewardPoints', 'isBlocked', 'favouriteRestaurants[]']);
  s += entity(520, 90, 320, 'Restaurant', ['_id (PK)', 'owner (FK → User)', 'name', 'slug (unique)', 'cuisineType[]', 'address{line1, area, city}', 'isApproved / isActive', 'avgRating', 'deliveryFee', 'coverImage']);
  s += entity(990, 90, 320, 'Dish', ['_id (PK)', 'restaurant (FK)', 'category (FK)', 'name', 'price / discountedPrice', 'isVeg / isAvailable', 'spiceLevel', 'image', 'totalOrders']);
  s += entity(1360, 90, 210, 'Category', ['_id (PK)', 'name', 'slug', 'image', 'isActive']);
  s += entity(60, 470, 300, 'Cart', ['_id (PK)', 'user (FK, unique)', 'restaurant (FK)', 'items[]{dish, qty}', 'coupon{code, discount}', 'subtotal / total']);
  s += entity(520, 470, 320, 'Order', ['_id (PK)', 'orderNumber (BR000016)', 'customer (FK → User)', 'restaurant (FK)', 'deliveryPartner (FK)', 'items[]{dish, qty, price}', 'status (8 states)', 'payment{method, status}', 'subtotal / deliveryFee / total']);
  s += entity(990, 470, 300, 'Coupon', ['_id (PK)', 'code', 'discountType', 'discountValue', 'minOrderAmount', 'expiryDate']);
  s += entity(60, 780, 300, 'Address', ['_id (PK)', 'user (FK)', 'label (Home/Work)', 'line1, area, pincode', 'isDefault']);
  s += entity(520, 830, 320, 'Review', ['_id (PK)', 'user (FK)', 'restaurant (FK)', 'order (FK)', 'restaurantRating', 'deliveryRating']);

  const rel = (d, txt, tx, ty) => `<path d="${d}" stroke="${GOLD}" stroke-width="2" fill="none"/>` + label(tx, ty, txt, { size: 12, color: GOLD, bold: true });

  s += rel('M360,190 L518,190', '1 : N owns', 439, 178);
  s += rel('M840,190 L988,190', '1 : N serves', 914, 178);
  s += rel('M1310,190 L1358,190', '1:N', 1334, 172);
  s += rel('M360,330 C440,340 470,500 518,500', '1 : N places', 420, 372);
  s += rel('M360,560 L518,560', '1 : 1 holds', 439, 548);
  s += rel('M210,390 L210,468', '1 : N owns', 282, 434);
  s += rel('M210,678 L210,778', '1 : N saves', 282, 730);
  s += rel('M680,782 L680,828', '1:N reviews', 706, 812);
  s += rel('M360,440 L930,440 L930,880 L988,880', '1 : N saves', 700, 430);
  s += rel('M840,540 L988,540', 'N : M applies', 914, 528);

  s += label(w / 2, 1078, 'Only the principal attributes of each collection are shown; every schema also carries createdAt and updatedAt timestamps.', { size: 12.5, color: '#6B5347' });
  return svg(w, h, s);
};

(async () => {
  const jobs = [
    ['11-architecture.png', architecture()],
    ['12-dfd.png', dfd()],
    ['13-usecase.png', usecase()],
    ['14-er.png', er()],
  ];
  for (const [name, markup] of jobs) {
    await sharp(Buffer.from(markup)).png().toFile(path.join(OUT, name));
    console.log('wrote', name);
  }
})();
