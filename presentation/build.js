const path = require('path');
const fs = require('fs');
const PptxGenJS = require('pptxgenjs');

const pptx = new PptxGenJS();
pptx.layout = 'LAYOUT_WIDE';
pptx.author = 'BiteRush Team';
pptx.company = 'BSc IT - Semester 5';
pptx.subject = 'BiteRush - Online Food Ordering & Management System';
pptx.title = 'BiteRush Project Presentation';
pptx.lang = 'en-IN';
pptx.theme = { headFontFace: 'Segoe UI', bodyFontFace: 'Segoe UI', lang: 'en-IN' };

const W = 13.333, H = 7.5;
const FONT = 'Segoe UI', MONO = 'Consolas';
const C = {
  NAVY: '0B1F3A', NAVY2: '122B4B', NAVY3: '1B3A62', NAVY4: '24476F',
  ORANGE: 'FF7A1A', ORANGE2: 'FF9D5C', ORANGE3: 'FFC59E', ORANGE_SOFT: 'FFF2E8',
  WHITE: 'FFFFFF', BG: 'F7F9FC', TEXT: '172033', MUTED: '5B6B82', MUTED2: '8A98AC',
  BORDER: 'DCE4EE', LIGHT: 'EEF3F9', GREEN: '16A34A', GREEN_SOFT: 'E9F8EF',
  RED: 'DC2626', GOLD: 'F4B740',
};

const SCREENS = path.join(__dirname, 'assets', 'screens');
const THUMBS = path.join(__dirname, 'assets', 'thumbs');
const ICONS = path.join(__dirname, 'assets', 'icons');
const LOGO = path.join(__dirname, 'assets', 'logo', 'biterush-logo-700.png');
const screen = (name, thumb = false) => path.join(thumb ? THUMBS : SCREENS, name + '.jpg');
const iconPath = (name, color = 'orange') => path.join(ICONS, `${name}-${color}.png`);

const NONE = { color: 'FFFFFF', transparency: 100 };

function rect(s, x, y, w, h, fill, opts = {}) {
  const shape = opts.shape || pptx.ShapeType.roundRect;
  const o = {
    x, y, w, h,
    fill: { color: fill, transparency: opts.transparency ?? 0 },
    line: opts.line ? { color: opts.line, width: opts.lw ?? 0.75 } : NONE,
  };
  if (shape === pptx.ShapeType.roundRect) o.rectRadius = opts.r ?? 0.08;
  s.addShape(shape, o);
}

function t(s, text, x, y, w, h, opts = {}) {
  s.addText(text, {
    x, y, w, h, fontFace: opts.mono ? MONO : FONT, fontSize: opts.size ?? 10.5,
    color: opts.color ?? C.TEXT, bold: opts.bold ?? false, italic: opts.italic ?? false,
    align: opts.align ?? 'left', valign: opts.valign ?? 'top', margin: 0,
    charSpacing: opts.spacing ?? 0, lineSpacingMultiple: opts.lsm ?? 1.06,
    breakLine: false, fit: 'none', ...(opts.extra || {}),
  });
}

function icon(s, name, color, x, y, size) {
  s.addImage({ path: iconPath(name, color), x, y, w: size, h: size });
}

function iconCircle(s, name, x, y, d, bg, fg = 'orange', isize = null) {
  s.addShape(pptx.ShapeType.ellipse, { x, y, w: d, h: d, fill: { color: bg }, line: NONE });
  const is = isize ?? d * 0.52;
  icon(s, name, fg, x + (d - is) / 2, y + (d - is) / 2, is);
}

function pill(s, text, x, y, w, h, fill, color, opts = {}) {
  rect(s, x, y, w, h, fill, { r: h / 2, line: opts.line || null, lw: 0.75, shape: pptx.ShapeType.roundRect });
  t(s, text, x + 0.05, y + 0.005, w - 0.1, h - 0.01, {
    size: opts.size ?? 8, bold: opts.bold ?? true, color, align: 'center', valign: 'middle', spacing: opts.spacing ?? 0.6,
  });
}

function arrowRight(s, x, y, w, color = C.ORANGE, width = 1.4) {
  s.addShape(pptx.ShapeType.line, { x, y, w, h: 0, line: { color, width, beginArrowType: 'none', endArrowType: 'triangle' } });
}

function arrowDown(s, x, y, h, color = C.ORANGE, width = 1.5) {
  s.addShape(pptx.ShapeType.line, { x, y, w: 0, h, line: { color, width, beginArrowType: 'none', endArrowType: 'triangle' } });
}

function header(s, num, tag, title, subtitle, opts = {}) {
  const dark = !!opts.dark;
  rect(s, 0, 0, W, 0.075, C.ORANGE, { shape: pptx.ShapeType.rect });
  t(s, tag, 0.62, 0.31, 8.4, 0.22, { size: 8.4, bold: true, color: C.ORANGE, spacing: 1.5 });
  t(s, title, 0.62, 0.55, 11.1, 0.52, { size: opts.titleSize ?? 25, bold: true, color: dark ? C.WHITE : C.NAVY });
  if (subtitle) t(s, subtitle, 0.62, 1.09, 11.45, 0.3, { size: 10.2, color: dark ? 'B9C7DA' : C.MUTED });
  rect(s, 12.08, 0.3, 0.64, 0.28, dark ? C.NAVY3 : C.WHITE, {
    line: dark ? '31517D' : C.BORDER, lw: 0.75, r: 0.09,
  });
  t(s, String(num).padStart(2, '0') + ' / 25', 12.08, 0.348, 0.64, 0.16, {
    size: 7.2, bold: true, color: dark ? C.ORANGE2 : C.NAVY, align: 'center',
  });
  if (!dark) rect(s, 0.62, 1.46, 12.1, 0.012, C.BORDER, { shape: pptx.ShapeType.rect });
}

function footer(s, dark = false) {
  rect(s, 0.62, 7.09, 12.1, 0.01, dark ? '2B466A' : C.BORDER, { shape: pptx.ShapeType.rect });
  t(s, 'BiteRush  ·  Online Food Ordering & Management System', 0.62, 7.18, 7.0, 0.18, {
    size: 7.4, color: dark ? '8FA3BE' : C.MUTED2,
  });
  t(s, 'BSc IT  ·  Semester 5', 10.0, 7.18, 2.72, 0.18, {
    size: 7.4, color: dark ? '8FA3BE' : C.MUTED2, align: 'right',
  });
}

function notes(s, text) { s.addNotes(text); }

// ============================================================ SLIDE 1
{
  const s = pptx.addSlide();
  s.background = { color: C.NAVY };
  rect(s, 8.98, 0, 4.36, H, C.NAVY, { shape: pptx.ShapeType.rect });
  s.addImage({ path: screen('cover-food'), x: 8.98, y: 0, w: 4.36, h: H });
  rect(s, 8.98, 0, 4.36, H, C.NAVY, { shape: pptx.ShapeType.rect, transparency: 42 });
  rect(s, 8.95, 0, 0.045, H, C.ORANGE, { shape: pptx.ShapeType.rect });
  s.addShape(pptx.ShapeType.ellipse, { x: 10.1, y: 5.45, w: 2.9, h: 2.9, fill: { color: C.NAVY, transparency: 25 }, line: { color: 'FFFFFF', transparency: 65, width: 0.75 } });

  rect(s, 0.7, 0.45, 1.72, 1.1, C.WHITE, { r: 0.13 });
  s.addImage({ path: LOGO, x: 0.78, y: 0.52, w: 1.56, h: 0.96 });
  pill(s, 'BSc IT · SEMESTER 5 PROJECT', 2.62, 0.58, 2.52, 0.34, C.NAVY3, C.ORANGE2, { size: 8, spacing: 1.1 });
  pill(s, 'AHMEDABAD · FOOD-TECH', 2.62, 1.02, 2.26, 0.3, C.NAVY2, 'C7D4E5', { size: 7, spacing: 1.1 });

  t(s, [{ text: 'Bite', options: { color: C.WHITE } }, { text: 'Rush', options: { color: C.ORANGE } }], 0.68, 1.61, 7.9, 0.95, { size: 54, bold: true });
  t(s, 'Online Food Ordering & Management System', 0.7, 2.5, 7.8, 0.5, { size: 22.5, bold: true, color: C.WHITE });
  t(s, 'A full-stack, multi-role platform for customers, kitchens, delivery partners and administrators — with food donation and loyalty built in.', 0.7, 3.1, 7.45, 0.6, { size: 11.2, color: 'C3D0E2', lsm: 1.15 });

  rect(s, 0.7, 3.86, 0.9, 0.045, C.ORANGE, { shape: pptx.ShapeType.rect });
  t(s, 'PROJECT TEAM', 1.72, 3.77, 2.0, 0.22, { size: 8.2, bold: true, color: C.ORANGE2, spacing: 1.4 });

  const team = [
    ['Patel Smitkumar Chetanbhai', 'Project Leader & Frontend Developer', '2402106040'],
    ['Panchal Dhruv Alkeshbhai', 'Team Member', '2402106031'],
    ['Bhatt Priyanshu Kapilbhai', 'Team Member', '2402106003'],
    ['Soni Henil Vipulbhai', 'Team Member', '2402106052'],
  ];
  team.forEach((m, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 0.7 + col * 3.87, y = 4.2 + row * 1.06;
    rect(s, x, y, 3.72, 0.92, C.NAVY2, { line: '2A4A72', r: 0.09 });
    rect(s, x, y + 0.14, 0.045, 0.64, C.ORANGE, { shape: pptx.ShapeType.rect });
    t(s, m[0], x + 0.18, y + 0.12, 3.44, 0.25, { size: 10.2, bold: true, color: C.WHITE });
    t(s, m[1], x + 0.18, y + 0.39, 3.44, 0.2, { size: 7.9, color: C.ORANGE2 });
    t(s, 'Enrollment No.  ' + m[2], x + 0.18, y + 0.63, 3.44, 0.18, { size: 8.1, color: 'AFC0D6', mono: false });
  });

  t(s, 'Academic project presentation  ·  BSc Information Technology  ·  Semester 5', 0.7, 6.73, 7.7, 0.25, { size: 8.4, color: '8FA3BE' });
  t(s, 'Ghar Ka Khana,\nDelivered Warm.', 9.38, 5.9, 3.55, 0.95, { size: 17, bold: true, color: C.WHITE, lsm: 1.08 });
  rect(s, 9.38, 5.74, 0.55, 0.04, C.ORANGE, { shape: pptx.ShapeType.rect });
  t(s, 'BiteRush  ·  Ahmedabad', 9.38, 6.93, 3.3, 0.2, { size: 8, color: 'DCE6F2' });

  notes(s, 'Good morning. We are presenting BiteRush, an online food ordering and management system built as our BSc IT Semester 5 project. BiteRush is more than a food menu website: it is a multi-vendor platform where customers order food, restaurant owners manage their kitchen, delivery partners complete deliveries, and an administrator controls the platform. It also includes a food donation module called Food for Everyone and a rewards programme called BiteRush Loyalty. Our team has four members: Smitkumar Patel is the project leader and frontend developer, and Dhruv, Priyanshu and Henil are team members. In the next slides we will explain the problem, the solution, the architecture, each module, the database, real APIs, security, and a complete order workflow. Please ask questions at the end.');
}

// ============================================================ SLIDE 2
{
  const s = pptx.addSlide();
  s.background = { color: C.BG };
  header(s, 2, '01 · INTRODUCTION', 'Introduction to BiteRush', 'One platform for ordering, kitchen operations, delivery, donations and rewards.');
  footer(s);

  rect(s, 0.62, 1.64, 6.1, 2.3, C.WHITE, { line: C.BORDER });
  rect(s, 0.62, 1.64, 0.07, 2.3, C.ORANGE, { shape: pptx.ShapeType.rect });
  t(s, 'What is BiteRush?', 0.88, 1.82, 5.5, 0.3, { size: 15, bold: true, color: C.NAVY });
  t(s, 'BiteRush is a full-stack, multi-vendor food ordering and management platform built for Ahmedabad. Customers order from multiple restaurants; restaurant owners manage menus and orders; delivery partners fulfil deliveries; and administrators control the platform.', 0.88, 2.2, 5.62, 0.9, { size: 10.4, color: C.TEXT, lsm: 1.18 });
  const chips = [['Multi-vendor marketplace', 2.02], ['4 role-based portals', 1.7], ['Food for Everyone', 1.55]];
  let cx = 0.88;
  chips.forEach(([label, w]) => { pill(s, label, cx, 3.34, w, 0.33, C.ORANGE_SOFT, 'A84A0A', { size: 8, bold: true, spacing: 0 }); cx += w + 0.11; });

  rect(s, 0.62, 4.08, 6.1, 2.82, C.WHITE, { line: C.BORDER });
  t(s, 'What the platform does', 0.88, 4.24, 5.5, 0.28, { size: 13.5, bold: true, color: C.NAVY });
  const does = [
    ['utensils', 'Order food', 'Browse restaurants, menus and categories; build a cart and check out.'],
    ['store', 'Run a kitchen', 'Manage dishes and move incoming orders from pending to ready.'],
    ['bike', 'Deliver orders', 'Approved riders receive assignments and update pickup-to-drop status.'],
    ['heart-handshake', 'Give back & earn', 'Donate or claim surplus food; earn weekly rewards and referral vouchers.'],
  ];
  does.forEach(([ic, title, body], i) => {
    const y = 4.62 + i * 0.56;
    iconCircle(s, ic, 0.86, y, 0.36, C.ORANGE_SOFT, 'orange', 0.2);
    t(s, title, 1.34, y + 0.01, 1.55, 0.2, { size: 9.8, bold: true, color: C.NAVY });
    t(s, body, 2.86, y + 0.01, 3.68, 0.2, { size: 8.6, color: C.MUTED });
  });

  rect(s, 6.95, 1.64, 5.77, 2.3, C.NAVY, { line: C.NAVY });
  t(s, 'BiteRush in numbers', 7.2, 1.82, 4.0, 0.3, { size: 14.5, bold: true, color: C.WHITE });
  t(s, 'Current local database snapshot', 7.2, 2.14, 3.5, 0.2, { size: 8.2, color: 'A9BCD4' });
  const stats = [['26', 'restaurants'], ['250', 'dishes'], ['51', 'users'], ['25', 'orders']];
  stats.forEach(([n, label], i) => {
    const x = 9.95 + (i % 2) * 1.33, y = i < 2 ? 1.86 : 2.88;
    t(s, n, x, y, 1.25, 0.42, { size: 25, bold: true, color: i % 3 === 0 ? C.ORANGE : C.WHITE });
    t(s, label, x, y + 0.42, 1.25, 0.2, { size: 8, color: 'B9C7DA' });
  });
  rect(s, 9.82, 2.38, 0.012, 0.82, '33527C', { shape: pptx.ShapeType.rect });
  t(s, '19 collections  ·  9 delivery partners  ·  13 categories  ·  5 donations', 7.2, 3.56, 5.2, 0.2, { size: 7.6, color: '9FB3CC' });

  rect(s, 6.95, 4.08, 5.77, 2.82, C.WHITE, { line: C.BORDER });
  t(s, 'Presentation roadmap', 7.2, 4.24, 5.0, 0.28, { size: 13.5, bold: true, color: C.NAVY });
  const roadmap = ['Problem, solution and objectives', 'Technology stack and system architecture', 'Four user roles and their modules', 'Database design, APIs and security', 'Live order workflow and real screenshots', 'Challenges, learning and future scope'];
  roadmap.forEach((item, i) => {
    const y = 4.64 + i * 0.36;
    s.addShape(pptx.ShapeType.ellipse, { x: 7.2, y: y + 0.02, w: 0.22, h: 0.22, fill: { color: i === 0 ? C.ORANGE : C.NAVY }, line: NONE });
    t(s, String(i + 1).padStart(2, '0'), 7.2, y + 0.064, 0.22, 0.13, { size: 6.6, bold: true, color: C.WHITE, align: 'center' });
    t(s, item, 7.54, y + 0.025, 4.7, 0.2, { size: 9.3, color: C.TEXT });
  });

  notes(s, 'BiteRush is a multi-vendor platform, which means one BiteRush account can order from many different restaurants. The main idea is simple: one order record is shared by the customer, the restaurant owner, the delivery partner and the administrator. A customer does not need to call the kitchen to ask whether the food is ready, because the same order status is visible to everyone. The right side shows the current local database snapshot: 26 restaurants, 250 dishes, 51 user accounts and 25 orders, spread across 19 MongoDB collections. We will use these real numbers throughout the presentation. The roadmap on the right shows the flow of the next slides.');
}

// ============================================================ SLIDE 3
{
  const s = pptx.addSlide();
  s.background = { color: C.NAVY };
  header(s, 3, '02 · PROBLEM STATEMENT', 'Why traditional food ordering needs a connected system', 'Five recurring gaps in phone-based and fragmented ordering — and their real impact.', { dark: true });
  footer(s, true);

  const problems = [
    ['01', 'clipboard-list', 'Manual ordering', 'Phone calls, paper notes and chat messages slow down order taking. Items, quantities and addresses are copied by hand, so mistakes are common.'],
    ['02', 'message-square', 'Communication gaps', 'The customer cannot see whether the kitchen accepted the order. Riders and kitchens coordinate through repeated calls, especially at peak hours.'],
    ['03', 'map-pin', 'Difficulty tracking orders', 'There is no shared status trail. Customers call again and again to ask where the food is, and staff leave their work to answer.'],
    ['04', 'bike', 'Delivery management problems', 'Assigning riders manually creates idle time, uneven workload and no clear record of pickup, route status or delivery completion.'],
    ['05', 'heart-handshake', 'Food wastage, no donation system', 'Surplus food from kitchens, events and homes has no simple listing or claim channel, so good food is often thrown away.'],
  ];
  problems.forEach(([num, ic, title, body], i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 0.62 + col * 4.11, y = 1.68 + row * 2.34;
    rect(s, x, y, 3.95, 2.17, C.NAVY2, { line: '28476F', r: 0.1 });
    t(s, num, x + 0.22, y + 0.2, 0.5, 0.22, { size: 9, bold: true, color: C.ORANGE, spacing: 1 });
    iconCircle(s, ic, x + 3.28, y + 0.16, 0.48, '1B3A62', 'orange', 0.26);
    t(s, title, x + 0.22, y + 0.5, 3.45, 0.3, { size: 13.2, bold: true, color: C.WHITE });
    t(s, body, x + 0.22, y + 0.92, 3.48, 1.05, { size: 9.2, color: 'C4D1E2', lsm: 1.16 });
  });

  const x = 0.62 + 2 * 4.11, y = 1.68 + 2.34;
  rect(s, x, y, 3.95, 2.17, '2A1B14', { line: C.ORANGE, lw: 1.1, r: 0.1 });
  t(s, 'THE IMPACT', x + 0.22, y + 0.22, 2.0, 0.2, { size: 8.5, bold: true, color: C.ORANGE2, spacing: 1.3 });
  t(s, 'What it costs everyone', x + 0.22, y + 0.52, 3.45, 0.3, { size: 13.2, bold: true, color: C.WHITE });
  const impacts = ['Slower service and lost orders', 'Weak customer trust and fewer repeat orders', 'Wasted food that could feed someone nearby'];
  impacts.forEach((it, idx) => {
    const yy = y + 0.98 + idx * 0.34;
    rect(s, x + 0.22, yy + 0.07, 0.07, 0.07, C.ORANGE, { shape: pptx.ShapeType.ellipse });
    t(s, it, x + 0.4, yy, 3.35, 0.24, { size: 9.2, color: 'E8DCD3' });
  });
  t(s, 'BiteRush answers each gap with one shared order lifecycle and four role-based portals.', 0.64, 6.72, 12.0, 0.24, { size: 9, italic: true, color: 'AFC0D6' });

  notes(s, 'This slide explains why we built BiteRush. In a traditional setup, a customer calls the restaurant, the order is written on paper or sent on a chat app, and then somebody calls the restaurant again to check the status. When the food is ready, staff call a delivery person manually. Each step depends on a phone call, and nothing is recorded in one place. The result is slow service, copy errors, poor tracking and wasted food. BiteRush solves this by making the order itself the shared record. For example, when the kitchen marks an order as ready, the backend automatically assigns an online rider and the customer sees the new status immediately. Our donation module also gives surplus food a simple listing and claim path.');
}

// ============================================================ SLIDE 4
{
  const s = pptx.addSlide();
  s.background = { color: C.BG };
  header(s, 4, '03 · PROPOSED SOLUTION', 'BiteRush: one connected platform, four accountable roles', 'A shared digital workflow replaces phone calls, paper notes and disconnected tools.');
  footer(s);

  t(s, 'From fragmented … to connected', 0.62, 1.62, 5.5, 0.28, { size: 12.5, bold: true, color: C.NAVY });
  const rows = [
    ['Phone or chat orders', 'Self-service menu, cart and checkout'],
    ['Menu updates by phone', 'Owner-managed dishes, prices and availability'],
    ['Repeated status calls', 'Seven-step order timeline shared with the customer'],
    ['Manual rider coordination', 'Ready order auto-assigned to an available rider'],
    ['Surplus food thrown away', 'Food for Everyone donation and claim workflow'],
    ['No reason to order again', 'Weekly streaks, vouchers, points and referrals'],
  ];
  rows.forEach(([before, after], i) => {
    const y = 1.99 + i * 0.8;
    rect(s, 0.62, y, 5.78, 0.7, C.WHITE, { line: C.BORDER, r: 0.08 });
    t(s, before, 0.8, y + 0.13, 1.95, 0.42, { size: 8.7, color: C.MUTED2 });
    arrowRight(s, 2.73, y + 0.35, 0.33, C.ORANGE, 1.3);
    t(s, after, 3.17, y + 0.11, 3.08, 0.48, { size: 9.4, bold: true, color: C.NAVY, lsm: 1.05 });
  });

  rect(s, 6.67, 1.62, 6.05, 4.98, C.WHITE, { line: C.BORDER, r: 0.1 });
  t(s, 'One platform, four connected roles', 6.92, 1.8, 5.4, 0.28, { size: 12.5, bold: true, color: C.NAVY });
  t(s, 'Every role works on the same order, menu and user records.', 6.92, 2.1, 5.4, 0.2, { size: 8.7, color: C.MUTED });

  const cx = 9.69, cy = 4.12;
  const hubD = 1.62;
  // connectors
  [[7.82, 2.68], [11.57, 2.68], [7.82, 5.5], [11.57, 5.5]].forEach(([px, py]) => {
    s.addShape(pptx.ShapeType.line, {
      x: Math.min(px, cx), y: Math.min(py, cy), w: Math.abs(cx - px), h: Math.abs(cy - py),
      flipH: cx < px, flipV: cy < py,
      line: { color: C.ORANGE3, width: 1.5, dash: 'dash' },
    });
  });
  s.addShape(pptx.ShapeType.ellipse, { x: cx - hubD / 2, y: cy - hubD / 2, w: hubD, h: hubD, fill: { color: C.ORANGE }, line: { color: C.ORANGE, width: 1 } });
  s.addShape(pptx.ShapeType.ellipse, { x: cx - hubD / 2 + 0.12, y: cy - hubD / 2 + 0.12, w: hubD - 0.24, h: hubD - 0.24, fill: { color: C.ORANGE, transparency: 100 }, line: { color: 'FFFFFF', width: 0.75, transparency: 45 } });
  t(s, 'BiteRush', cx - 0.7, cy - 0.25, 1.4, 0.32, { size: 14.5, bold: true, color: C.WHITE, align: 'center' });
  t(s, 'PLATFORM', cx - 0.7, cy + 0.08, 1.4, 0.2, { size: 7.3, bold: true, color: C.WHITE, align: 'center', spacing: 1.5 });

  const roles = [
    [7.0, 2.42, 'user', 'Customer', 'places and tracks orders'],
    [10.78, 2.42, 'store', 'Restaurant Owner', 'accepts and prepares'],
    [7.0, 5.22, 'bike', 'Delivery Partner', 'picks up and delivers'],
    [10.78, 5.22, 'shield-check', 'Administrator', 'approves and governs'],
  ];
  roles.forEach(([x, y, ic, title, sub]) => {
    rect(s, x, y, 1.86, 0.74, C.NAVY, { line: C.NAVY, r: 0.1 });
    icon(s, ic, 'orange', x + 0.16, y + 0.2, 0.32);
    t(s, title, x + 0.56, y + 0.14, 1.24, 0.2, { size: 9.2, bold: true, color: C.WHITE });
    t(s, sub, x + 0.56, y + 0.37, 1.24, 0.28, { size: 6.9, color: 'B8C8DC', lsm: 1.0 });
  });
  t(s, 'Single source of truth  →  shared data  →  fewer calls', 6.92, 6.18, 5.55, 0.22, { size: 8.5, bold: true, color: C.ORANGE, align: 'center' });

  t(s, 'The central database stores users, menus, carts, orders, donations, coupons and rewards, so every portal reads the same current state.', 0.62, 6.78, 12.05, 0.22, { size: 8.3, italic: true, color: C.MUTED });

  notes(s, 'This slide shows the proposed solution in one view. On the left, each old problem is paired with the BiteRush replacement. For example, instead of calling the kitchen to ask about the order, the customer opens the tracking page and sees the same status that the kitchen and rider updated. On the right, the orange circle is the BiteRush platform. All four roles connect to it, but each role has its own portal and permissions. A customer places the order, the owner accepts and prepares it, the delivery partner picks it up, and the admin approves accounts and monitors the platform. The important design decision is the single order record: all four roles read and update the same record through controlled APIs, so there is no separate register or notebook.');
}

// ============================================================ SLIDE 5
{
  const s = pptx.addSlide();
  s.background = { color: C.BG };
  header(s, 5, '04 · PROJECT OBJECTIVES', 'Project objectives', 'Six goals shape both the feature set and the database design.');
  footer(s);

  const objs = [
    ['shopping-bag', 'Easy food ordering', 'Let a customer find a kitchen, explore its menu and place an order in a few simple steps.', 'Home, search, cart, checkout, saved addresses'],
    ['store', 'Restaurant management', 'Give owners a dedicated dashboard for profile, dishes, incoming orders, offers and sales.', '8 owner pages under /restaurant'],
    ['bike', 'Delivery management', 'Assign ready orders to available riders and follow each delivery from pickup to doorstep.', 'Rider portal, online toggle, assignments, earnings'],
    ['map-pin', 'Real-time order status', 'Show one consistent status and history to customer, kitchen, rider and administrator.', 'Order.statusHistory + 7-step timeline'],
    ['heart-handshake', 'Food donation & community', 'Reduce waste by listing surplus food and letting nearby people claim it safely.', 'Food for Everyone, Donation, DonationClaim'],
    ['gift', 'Rewards & engagement', 'Reward repeat orders with weekly streaks, points, vouchers, birthdays and referrals.', 'LoyaltySettings, reward transactions, vouchers'],
  ];
  objs.forEach(([ic, title, body, evidence], i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 0.62 + col * 4.11, y = 1.66 + row * 2.38;
    rect(s, x, y, 3.95, 2.2, C.WHITE, { line: C.BORDER, r: 0.1 });
    rect(s, x, y, 3.95, 0.055, C.ORANGE, { shape: pptx.ShapeType.rect });
    iconCircle(s, ic, x + 0.2, y + 0.2, 0.46, C.ORANGE_SOFT, 'orange', 0.25);
    t(s, title, x + 0.78, y + 0.23, 3.0, 0.26, { size: 12.2, bold: true, color: C.NAVY });
    t(s, body, x + 0.22, y + 0.8, 3.5, 0.8, { size: 9.3, color: C.TEXT, lsm: 1.14 });
    rect(s, x + 0.22, y + 1.68, 3.5, 0.012, C.BORDER, { shape: pptx.ShapeType.rect });
    t(s, 'EVIDENCE', x + 0.22, y + 1.76, 0.75, 0.17, { size: 6.4, bold: true, color: C.MUTED2, spacing: 0.8 });
    t(s, evidence, x + 0.98, y + 1.75, 2.76, 0.28, { size: 7.8, bold: true, color: 'B45309' });
  });

  t(s, 'Success means every role can complete its part on the same order record — without a phone call.', 0.62, 6.68, 12.0, 0.24, { size: 9.2, bold: true, color: C.NAVY, align: 'center' });

  notes(s, 'We defined six objectives before starting the implementation. The first three are operational: easy ordering for customers, a real management dashboard for restaurant owners, and a proper delivery workflow for riders. The fourth objective is visibility: the order status must be the same for everyone, which is why we store a status history array on each order. The fifth objective is social impact: our Food for Everyone module lets a user list surplus food and another user claim it. The sixth objective is retention: BiteRush Rewards gives points, weekly streak milestones, referral vouchers and birthday rewards. Each card shows where the objective is implemented in the project, so every goal is tied to real code and real database collections.');
}

// ============================================================ SLIDE 6
{
  const s = pptx.addSlide();
  s.background = { color: C.BG };
  header(s, 6, '05 · EXISTING VS PROPOSED SYSTEM', 'Existing system vs proposed system', 'Traditional phone-based ordering compared with the implemented BiteRush workflow.');
  footer(s);

  const rows = [
    ['Ordering channel', 'Calls, walk-ins or messaging apps', 'Self-service web app with menu, cart and checkout'],
    ['Menu and prices', 'Printed cards or PDFs; every change needs reprinting', 'Owner updates dishes, prices and availability from the dashboard'],
    ['Order confirmation', 'Customer has to call again to confirm', 'Owner accepts in the dashboard; the status is visible to the customer'],
    ['Order tracking', 'Repeated phone calls; no shared history or ETA trail', 'Seven status steps from Placed to Delivered, with timestamps'],
    ['Delivery coordination', 'Staff call riders manually and track on their phones', 'Ready order auto-assigns the first approved, online, idle rider'],
    ['Restaurant onboarding', 'Informal listing with little or no verification', 'Admin approves or rejects restaurant and rider accounts'],
    ['Payments', 'Cash only, or a separate payment app', 'Cash on Delivery + simulated online payment with payment status'],
    ['Surplus food', 'Usually discarded or shared informally', 'Food for Everyone listing, claim and completion workflow'],
    ['Customer retention', 'No structured loyalty or referral system', 'Weekly streaks, points, vouchers, birthdays and referrals'],
  ];
  const tableRows = [
    [
      { text: 'Dimension', options: { bold: true, color: C.WHITE, fill: { color: C.NAVY }, fontSize: 9.6 } },
      { text: 'Traditional / manual system', options: { bold: true, color: C.WHITE, fill: { color: '27405F' }, fontSize: 9.6 } },
      { text: 'BiteRush proposed system', options: { bold: true, color: C.WHITE, fill: { color: C.ORANGE }, fontSize: 9.6 } },
    ],
    ...rows.map((r, i) => [
      { text: r[0], options: { bold: true, color: C.NAVY, fill: { color: i % 2 ? 'F2F6FA' : C.WHITE }, fontSize: 8.9 } },
      { text: r[1], options: { color: C.MUTED, fill: { color: i % 2 ? 'F2F6FA' : C.WHITE }, fontSize: 8.8 } },
      { text: r[2], options: { color: C.TEXT, bold: true, fill: { color: i % 2 ? 'FFEBDD' : C.ORANGE_SOFT }, fontSize: 8.8 } },
    ]),
  ];
  s.addTable(tableRows, {
    x: 0.62, y: 1.64, w: 12.1, colW: [2.05, 4.6, 5.45], rowH: 0.455,
    fontFace: FONT, margin: 0.05, border: { type: 'solid', color: C.BORDER, pt: 0.75 }, valign: 'middle', autoPage: false,
  });
  t(s, 'Note: this academic build uses real Cash on Delivery and a simulated online payment option; no money is charged. Tracking is status-based, not live GPS.', 0.64, 6.62, 12.0, 0.22, { size: 8.3, italic: true, color: C.MUTED });
  t(s, 'Sources: implemented routes, controllers and UI pages of the BiteRush project.', 0.64, 6.86, 12.0, 0.2, { size: 7.8, color: C.MUTED2 });

  notes(s, 'This comparison table is the core justification for the project. The left data column is the traditional process, and the right column is what BiteRush actually implements. For example, in the traditional system the customer calls to confirm and calls again to track. In BiteRush, the owner accepts the order in the dashboard and the customer sees the status change immediately. For delivery, the system does not wait for a phone call: when the owner marks the order ready, the backend finds the first approved rider who is online and has no active order. At the bottom we clearly state two limits: online payment is simulated, and tracking is based on status, not live GPS. We do not want to claim features that are not in the code.');
}

// ============================================================ SLIDE 7
{
  const s = pptx.addSlide();
  s.background = { color: C.BG };
  header(s, 7, '06 · TECHNOLOGY STACK', 'Technology stack — and why each piece was chosen', 'Every item below is used in the project source code.');
  footer(s);

  const stack = [
    ['code-2', 'React 18 + Vite', 'FRONTEND', 'Component-based UI with lazy-loaded routes and fast development builds.'],
    ['layers', 'Tailwind CSS', 'STYLING', 'Utility-first classes create one consistent, responsive design system.'],
    ['route', 'React Router v6 + Axios', 'ROUTING & HTTP', 'Role-based routes and one Axios instance with a Bearer-token interceptor.'],
    ['server', 'Node.js + Express 4', 'BACKEND / API', '16 REST route modules under /api, async handlers and central error handling.'],
    ['database', 'MongoDB + Mongoose 7', 'DATABASE', 'Flexible documents for nested order items and history, with schema validation.'],
    ['key-round', 'JWT + bcryptjs', 'AUTHENTICATION', 'Stateless login sessions with signed tokens and salted password hashes.'],
    ['package', 'Multer', 'FILE UPLOADS', 'Disk storage for dish, restaurant and donation images, with type and size checks.'],
    ['sparkles', 'Lucide React + tooling', 'UI & SUPPORT', 'Consistent icon set; Morgan logs requests, dotenv loads environment values.'],
  ];
  stack.forEach(([ic, title, tag, body], i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 0.62 + col * 3.07, y = 1.64 + row * 2.35;
    rect(s, x, y, 2.93, 2.18, C.WHITE, { line: C.BORDER, r: 0.1 });
    iconCircle(s, ic, x + 0.18, y + 0.18, 0.42, C.NAVY, 'orange', 0.23);
    t(s, tag, x + 0.18, y + 0.7, 2.55, 0.16, { size: 6.5, bold: true, color: C.ORANGE, spacing: 1.2 });
    t(s, title, x + 0.18, y + 0.88, 2.6, 0.48, { size: 11.2, bold: true, color: C.NAVY, lsm: 1.0 });
    t(s, body, x + 0.18, y + 1.38, 2.6, 0.68, { size: 8.4, color: C.MUTED, lsm: 1.13 });
  });

  rect(s, 0.62, 6.34, 12.1, 0.54, C.NAVY, { line: C.NAVY, r: 0.1 });
  const flow = ['Browser / mobile web', 'React + Axios', 'Express REST API', 'Mongoose', 'MongoDB'];
  flow.forEach((f, i) => {
    const x = 0.88 + i * 2.4;
    t(s, f, x, 6.5, 1.95, 0.22, { size: 9.5, bold: true, color: i === 0 || i === flow.length - 1 ? C.ORANGE2 : C.WHITE, align: 'center' });
    if (i < flow.length - 1) arrowRight(s, x + 2.06, 6.61, 0.25, C.ORANGE, 1.2);
  });
  t(s, 'In development, Vite proxies /api and /uploads to the Express server on port 5000.', 0.64, 6.94, 12.0, 0.18, { size: 7.8, italic: true, color: C.MUTED });

  notes(s, 'This slide lists only technologies that exist in our package files and code. On the frontend we use React 18 with Vite, Tailwind CSS for styling, React Router v6 for role-based routes, Axios for API calls, and Lucide React for icons. On the backend we use Node.js and Express 4 with 16 route modules. MongoDB stores documents, and Mongoose 7 gives us schemas, validation and populate. Authentication uses JSON Web Tokens signed with a secret, and bcryptjs hashes passwords before saving. Multer stores uploaded images locally. We also use Morgan for request logs, dotenv for environment values, cors and slugify. The bottom strip shows the request path: React calls an Express endpoint through Axios, the controller uses Mongoose, and MongoDB returns the data.');
}

// ============================================================ SLIDE 8
{
  const s = pptx.addSlide();
  s.background = { color: C.NAVY };
  header(s, 8, '07 · SYSTEM ARCHITECTURE', 'How the frontend, backend and database work together', 'Layered architecture with one React client, one REST API and one MongoDB database.', { dark: true });
  footer(s, true);

  const roles = [
    ['user', 'Customer', 'browse · order · track · rewards'],
    ['store', 'Restaurant Owner', 'menu · orders · offers · analytics'],
    ['bike', 'Delivery Partner', 'online · pickup · delivery · earnings'],
    ['shield-check', 'Administrator', 'approve · manage · monitor · configure'],
  ];
  roles.forEach(([ic, title, sub], i) => {
    const x = 0.62 + i * 3.06;
    rect(s, x, 1.56, 2.93, 0.68, C.NAVY2, { line: '2F517D', r: 0.09 });
    icon(s, ic, 'orange', x + 0.15, yFix(1.56, 0.68, 0.28), 0.28);
    t(s, title, x + 0.53, 1.64, 2.25, 0.2, { size: 9.8, bold: true, color: C.WHITE });
    t(s, sub, x + 0.53, 1.87, 2.25, 0.18, { size: 6.9, color: 'AFC1D7' });
  });
  arrowDown(s, 6.665, 2.27, 0.26, C.ORANGE, 1.8);
  t(s, 'HTTPS  ·  JSON  ·  Bearer token', 6.86, 2.31, 2.5, 0.16, { size: 7.4, color: 'AFC1D7' });

  rect(s, 0.62, 2.58, 12.1, 0.72, C.ORANGE, { line: C.ORANGE, r: 0.09 });
  t(s, 'REACT 18 FRONTEND', 0.88, 2.7, 2.85, 0.24, { size: 12.2, bold: true, color: C.WHITE });
  t(s, 'Vite · Tailwind CSS · React Router v6 · Auth / Cart / Notification contexts · 16 service modules', 3.6, 2.75, 8.85, 0.22, { size: 8.6, color: 'FFF7F0' });
  t(s, 'Browser', 11.35, 2.69, 1.15, 0.2, { size: 8.2, bold: true, color: C.WHITE, align: 'right' });

  arrowDown(s, 6.665, 3.34, 0.24, C.ORANGE, 1.8);
  t(s, 'REST request  ·  route + JSON body', 6.86, 3.37, 3.7, 0.16, { size: 7.4, color: 'AFC1D7' });

  rect(s, 0.62, 3.62, 12.1, 0.76, C.NAVY2, { line: C.ORANGE, lw: 1.2, r: 0.09 });
  t(s, 'NODE.JS + EXPRESS REST API', 0.88, 3.74, 4.0, 0.24, { size: 12.2, bold: true, color: C.WHITE });
  t(s, '16 route modules  ·  protect / restrictTo middleware  ·  controllers  ·  loyalty service  ·  Multer uploads', 4.75, 3.79, 7.7, 0.22, { size: 8.6, color: 'C7D5E6' });

  const cross = [
    ['key-round', 'Auth & RBAC', 'JWT verify → req.user → role check'],
    ['package', 'File uploads', 'Multer disk storage → /uploads static'],
    ['gift', 'Rewards service', 'streaks, vouchers, referrals, points'],
  ];
  cross.forEach(([ic, title, sub], i) => {
    const x = 0.62 + i * 4.08;
    rect(s, x, 4.52, 3.96, 0.52, C.NAVY3, { line: '2F517D', r: 0.08 });
    icon(s, ic, 'orange', x + 0.14, 4.64, 0.25);
    t(s, title, x + 0.5, 4.58, 1.15, 0.18, { size: 8.2, bold: true, color: C.WHITE });
    t(s, sub, x + 1.56, 4.58, 2.3, 0.36, { size: 7.1, color: 'C1D0E1', valign: 'middle' });
  });
  arrowDown(s, 6.665, 5.12, 0.24, C.ORANGE, 1.8);
  t(s, 'Mongoose queries  ·  populate() references', 6.86, 5.15, 4.0, 0.16, { size: 7.4, color: 'AFC1D7' });

  rect(s, 0.62, 5.4, 12.1, 0.72, C.NAVY2, { line: '3A6294', lw: 1, r: 0.09 });
  t(s, 'MONGODB + MONGOOSE 7', 0.88, 5.52, 3.75, 0.24, { size: 12.2, bold: true, color: C.WHITE });
  t(s, '19 collections  ·  schema validation  ·  ObjectId references  ·  unique / sparse indexes', 4.55, 5.57, 7.9, 0.22, { size: 8.6, color: 'C7D5E6' });
  icon(s, 'database', 'orange', 12.15, 5.57, 0.38);

  const steps = [
    ['1', 'Request', 'A user action calls a service function; Axios attaches the JWT and sends JSON.'],
    ['2', 'Process', 'Express matches the route, middleware checks the token and role, the controller runs business logic.'],
    ['3', 'Respond', 'Mongoose returns documents; the API sends one JSON envelope and React updates the page.'],
  ];
  steps.forEach(([n, title, body], i) => {
    const x = 0.62 + i * 4.08;
    rect(s, x, 6.28, 3.96, 0.68, C.NAVY, { line: '2B4A72', r: 0.08 });
    t(s, n, x + 0.16, 6.4, 0.26, 0.26, { size: 14, bold: true, color: C.ORANGE });
    t(s, title, x + 0.48, 6.36, 0.85, 0.18, { size: 8.2, bold: true, color: C.WHITE });
    t(s, body, x + 0.48, 6.55, 3.32, 0.34, { size: 6.9, color: 'B9C8DA', lsm: 1.02 });
  });

  notes(s, 'This is the architecture of BiteRush. The top row shows the four user roles. All of them use the same React frontend, but each role sees different routes. The frontend is built with React 18, Vite, Tailwind and React Router, and it talks to the backend through Axios service modules. The backend is a Node.js and Express REST API with 16 route modules. When a request arrives, middleware checks the JWT and the user role before the controller runs. Controllers use Mongoose models to read or write MongoDB. Some operations also call the loyalty service, for example when an order is delivered. The response goes back as JSON, and React updates the screen. The three boxes at the bottom summarise the request, processing and response steps.');
}
function yFix(y, h, ch) { return y + (h - ch) / 2; }

// ============================================================ SLIDE 9
{
  const s = pptx.addSlide();
  s.background = { color: C.BG };
  header(s, 9, '08 · USER ROLES & ACCESS CONTROL', 'Four user roles, four focused portals', 'Access is defined by User.role and enforced on both the client and the server.');
  footer(s);

  const roleCards = [
    ['01', 'user', 'Customer', '/dashboard · /cart · /rewards', [
      'Register, log in and edit profile',
      'Browse and search restaurants and dishes',
      'Manage cart, coupons and addresses',
      'Place orders: COD or simulated online',
      'Track status and view order history',
      'Review, favourite, earn rewards, donate or claim',
    ]],
    ['02', 'store', 'Restaurant Owner', '/restaurant/* · 8 pages', [
      'Dashboard: orders, revenue, pending, dishes',
      'Edit restaurant profile and open state',
      'Add, edit, hide or delete dishes',
      'Accept or reject incoming orders',
      'Move order: confirmed → preparing → ready',
      'Manage offers and view kitchen analytics',
    ]],
    ['03', 'bike', 'Delivery Partner', '/delivery/* · 5 pages', [
      'Rider profile and approval status',
      'Go online or offline when approved',
      'View assigned pickup and drop details',
      'Mark picked up → on the way → delivered',
      'See ₹40 per delivery and delivery history',
      'Update only orders assigned to them',
    ]],
    ['04', 'shield-check', 'Administrator', '/admin/* · 15 pages', [
      'Platform overview and live counts',
      'Approve or reject restaurants and riders',
      'Inspect, edit, block or unblock users',
      'Manage dishes, categories and orders',
      'Offers, deals, donations and loyalty settings',
      'Reports and platform settings',
    ]],
  ];
  roleCards.forEach(([num, ic, role, portal, bullets], i) => {
    const x = 0.62 + i * 3.07, y = 1.64;
    rect(s, x, y, 2.93, 4.86, C.WHITE, { line: C.BORDER, r: 0.1 });
    rect(s, x, y, 2.93, 0.86, C.NAVY, { line: C.NAVY, r: 0.1 });
    rect(s, x, y + 0.72, 2.93, 0.14, C.NAVY, { shape: pptx.ShapeType.rect });
    iconCircle(s, ic, x + 0.17, y + 0.18, 0.48, C.NAVY3, 'orange', 0.26);
    t(s, num, x + 2.48, y + 0.13, 0.3, 0.18, { size: 8.3, bold: true, color: '6C89AC', align: 'right' });
    t(s, role, x + 0.76, y + 0.2, 1.95, 0.26, { size: 12.2, bold: true, color: C.WHITE });
    t(s, 'Role-based portal', x + 0.76, y + 0.47, 1.95, 0.18, { size: 7.2, color: 'AFC1D7' });
    t(s, portal, x + 0.2, y + 1.02, 2.58, 0.2, { size: 7.4, bold: true, color: C.ORANGE, mono: true });
    bullets.forEach((b, bi) => {
      const by = y + 1.34 + bi * 0.55;
      s.addShape(pptx.ShapeType.ellipse, { x: x + 0.22, y: by + 0.06, w: 0.065, h: 0.065, fill: { color: C.ORANGE }, line: NONE });
      t(s, b, x + 0.37, by, 2.4, 0.47, { size: 8.8, color: C.TEXT, lsm: 1.08 });
    });
  });

  rect(s, 0.62, 6.62, 12.1, 0.4, C.NAVY, { line: C.NAVY, r: 0.08 });
  icon(s, 'lock', 'orange', 0.82, 6.7, 0.23);
  t(s, 'Registration allows only customer, restaurant_owner or delivery_partner — never admin.  ProtectedRoute guards pages; protect + restrictTo guard APIs.', 1.16, 6.71, 11.3, 0.22, { size: 8.3, bold: true, color: C.WHITE });

  notes(s, 'BiteRush has four roles. A customer gets the main website: restaurants, cart, checkout, tracking, rewards, favourite restaurants and donations. A restaurant owner gets the restaurant portal, which has eight pages: dashboard, profile, menu, add or edit dish, orders, offers and analytics. A delivery partner gets five pages for dashboard, assignments, history, earnings and profile. The administrator gets the largest portal: 15 pages covering users, restaurants, approvals, riders, dishes, categories, orders, offers, donations, loyalty, deals, reports and settings. Notice that the role is stored on the User document as an enum. When someone registers publicly, the backend allows only customer, restaurant owner or delivery partner, so nobody can create an admin account through the sign-up form. The bottom strip explains that the frontend guards pages and the backend guards APIs.');
}

// ============================================================ SLIDE 10
{
  const s = pptx.addSlide();
  s.background = { color: C.BG };
  header(s, 10, '09 · CUSTOMER MODULE', 'Customer experience: from craving to doorstep', 'A single journey across discovery, ordering, payment, tracking and rewards.');
  footer(s);

  const steps = [
    ['Create an account or log in', 'Register as a customer; login returns a JWT and the role.'],
    ['Discover food', 'Home search, categories, today\'s deals and "Recommended for you".'],
    ['Choose a kitchen', 'Restaurant list with cuisine, rating and delivery fee; open the menu.'],
    ['Build the cart', 'Add dishes and adjust quantity; the cart holds one restaurant at a time.'],
    ['Apply a coupon', 'Enter a valid code; the discount updates the order summary.'],
    ['Checkout', 'Select a saved address, choose COD or simulated online, and place the order.'],
    ['Track, review and earn', 'Follow the seven-step timeline; rate the meal and collect reward benefits.'],
  ];
  steps.forEach(([title, body], i) => {
    const y = 1.68 + i * 0.72;
    if (i < steps.length - 1) rect(s, 0.84, y + 0.36, 0.018, 0.64, 'F3C3A1', { shape: pptx.ShapeType.rect });
    s.addShape(pptx.ShapeType.ellipse, { x: 0.68, y: y + 0.06, w: 0.34, h: 0.34, fill: { color: i === 6 ? C.NAVY : C.ORANGE }, line: NONE });
    t(s, String(i + 1), 0.68, y + 0.105, 0.34, 0.22, { size: 10, bold: true, color: C.WHITE, align: 'center' });
    t(s, title, 1.2, y, 4.9, 0.22, { size: 10.5, bold: true, color: C.NAVY });
    t(s, body, 1.2, y + 0.23, 5.0, 0.38, { size: 8.6, color: C.MUTED, lsm: 1.08 });
  });

  rect(s, 6.55, 1.64, 6.17, 3.94, C.WHITE, { line: C.BORDER, r: 0.08 });
  s.addImage({ path: screen('06-customer-dashboard'), x: 6.62, y: 1.71, w: 6.03, h: 3.77 });
  pill(s, 'ACTUAL UI · CUSTOMER DASHBOARD', 6.72, 1.81, 2.18, 0.25, C.NAVY, C.WHITE, { size: 6.6, spacing: 0.5 });

  const mini = [
    ['heart', 'Favourites', 'Save kitchens for quick reorder'],
    ['map-pin', 'Addresses', 'Saved delivery locations for checkout'],
    ['star', 'Reviews', 'Ratings and comments after delivery'],
  ];
  mini.forEach(([ic, title, body], i) => {
    const x = 6.55 + i * 2.08, y = 5.7;
    rect(s, x, y, 1.97, 1.12, C.WHITE, { line: C.BORDER, r: 0.09 });
    iconCircle(s, ic, x + 0.14, y + 0.16, 0.32, C.ORANGE_SOFT, 'orange', 0.18);
    t(s, title, x + 0.53, y + 0.16, 1.35, 0.2, { size: 9.2, bold: true, color: C.NAVY });
    t(s, body, x + 0.14, y + 0.55, 1.7, 0.48, { size: 7.6, color: C.MUTED, lsm: 1.08 });
  });

  notes(s, 'The customer module is the main public journey. A new user registers as a customer, and after login the JWT is stored and attached to API requests. On the home page the customer can search, browse categories and see active offers. The restaurant page loads the menu for that kitchen. When a dish is added, the cart stores the item with its price, image and quantity, and the cart is limited to one restaurant at a time. At checkout the customer picks a saved address and a payment method. Cash on Delivery is real; online payment is simulated for the academic demo. After placing the order, the customer can track it, check order history, and later rate the restaurant. The screenshot on the right is our real customer dashboard for Priya Desai.');
}

// ============================================================ SLIDE 11
{
  const s = pptx.addSlide();
  s.background = { color: C.BG };
  header(s, 11, '10 · RESTAURANT MANAGEMENT MODULE', 'Restaurant management: one kitchen dashboard', 'Owners control their profile, menu and incoming orders without calling the platform team.');
  footer(s);

  rect(s, 0.62, 1.64, 6.55, 4.18, C.WHITE, { line: C.BORDER, r: 0.08 });
  s.addImage({ path: screen('12-restaurant-dashboard'), x: 0.69, y: 1.71, w: 6.41, h: 4.01 });
  pill(s, 'ACTUAL UI · OWNER DASHBOARD', 0.79, 1.81, 1.95, 0.25, C.NAVY, C.WHITE, { size: 6.5, spacing: 0.5 });
  t(s, 'Gujarati Thali House owner portal: 4 orders, ₹2,799 revenue, 10 dishes in menu.', 0.64, 5.92, 6.5, 0.2, { size: 7.9, italic: true, color: C.MUTED });

  const blocks = [
    ['store', 'Dashboard & profile', 'Today\'s orders, revenue, pending requests and dish count; edit restaurant details and open/closed state.'],
    ['utensils', 'Menu management', 'Add, edit, hide or delete dishes; set price, category, veg flag, spice level and image upload.'],
    ['list-checks', 'Incoming orders', 'Accept → confirmed, reject → cancelled, then start preparing and mark ready.'],
    ['ticket', 'Offers & analytics', 'Owner coupons and kitchen analytics, including sales and top-performing dishes.'],
  ];
  blocks.forEach(([ic, title, body], i) => {
    const y = 1.64 + i * 1.12;
    rect(s, 7.42, y, 5.3, 1.0, C.WHITE, { line: C.BORDER, r: 0.09 });
    iconCircle(s, ic, 7.58, y + 0.18, 0.42, C.ORANGE_SOFT, 'orange', 0.23);
    t(s, title, 8.13, y + 0.15, 4.35, 0.22, { size: 10.7, bold: true, color: C.NAVY });
    t(s, body, 8.13, y + 0.4, 4.4, 0.5, { size: 8.5, color: C.MUTED, lsm: 1.1 });
  });

  rect(s, 0.62, 6.38, 12.1, 0.52, C.ORANGE_SOFT, { line: 'FFD0B3', r: 0.08 });
  icon(s, 'bike', 'orange', 0.82, 6.5, 0.27);
  t(s, 'When the owner marks an order "ready", the backend automatically assigns the first approved, online rider with no current order — the owner does not choose the rider manually.', 1.22, 6.46, 11.25, 0.4, { size: 8.7, bold: true, color: '8A3A08', valign: 'middle' });

  notes(s, 'This is the restaurant owner module. The screenshot shows the dashboard for Gujarati Thali House. The four cards at the top are today\'s orders, today\'s revenue, pending requests and total dishes. In the screenshot there are 10 dishes and ₹2,799 revenue. On the left sidebar the owner can open profile, menu management, orders, offers and analytics. Menu changes are stored in the Dish collection, and availability is controlled with the isAvailable flag, so an unavailable dish is hidden from customers. The key workflow is on the orders page: the owner accepts a pending order, starts preparing, and marks it ready. When the order becomes ready, the backend does an automatic rider assignment. This is an important backend rule that we implemented to remove manual coordination calls.');
}

// ============================================================ SLIDE 12
{
  const s = pptx.addSlide();
  s.background = { color: C.BG };
  header(s, 12, '11 · DELIVERY PARTNER MODULE', 'Delivery partner workflow: pickup to doorstep', 'Approved riders receive ready orders, update status and earn ₹40 per completed delivery.');
  footer(s);

  rect(s, 0.62, 1.64, 6.55, 4.2, C.WHITE, { line: C.BORDER, r: 0.08 });
  s.addImage({ path: screen('15-delivery-dashboard'), x: 0.69, y: 1.71, w: 6.41, h: 4.01 });
  pill(s, 'ACTUAL UI · RIDER DASHBOARD', 0.79, 1.81, 1.95, 0.25, C.NAVY, C.WHITE, { size: 6.5, spacing: 0.5 });
  t(s, 'Ramesh Kumar is online: 50 deliveries completed and ₹2,000 total earnings.', 0.64, 5.94, 6.45, 0.2, { size: 7.9, italic: true, color: C.MUTED });

  const steps = [
    ['circle-check', 'Go online', 'The online/offline toggle is allowed only when the rider profile exists and is approved by an admin.'],
    ['bell', 'Receive assignment', 'When an order becomes ready, the backend assigns an approved, online rider with currentOrder = null.'],
    ['map-pin', 'View pickup and drop', 'Assigned order shows restaurant address, customer address and phone numbers.'],
    ['truck', 'Pick up and travel', 'Accept sets picked_up; next update sets on_the_way. Each change is added to statusHistory.'],
    ['package', 'Complete delivery', 'Delivered adds ₹40 to earnings, clears currentOrder, marks COD paid and runs reward processing.'],
  ];
  steps.forEach(([ic, title, body], i) => {
    const y = 1.64 + i * 0.9;
    rect(s, 7.42, y, 5.3, 0.8, C.WHITE, { line: C.BORDER, r: 0.09 });
    iconCircle(s, ic, 7.56, y + 0.13, 0.38, C.ORANGE_SOFT, 'orange', 0.21);
    t(s, title, 8.07, y + 0.1, 4.45, 0.2, { size: 10.2, bold: true, color: C.NAVY });
    t(s, body, 8.07, y + 0.31, 4.48, 0.42, { size: 8.0, color: C.MUTED, lsm: 1.07 });
  });

  rect(s, 0.62, 6.38, 12.1, 0.52, C.NAVY, { line: C.NAVY, r: 0.08 });
  icon(s, 'shield-check', 'orange', 0.82, 6.5, 0.26);
  t(s, 'Ownership check: only the rider whose DeliveryPartner profile matches order.deliveryPartner can mark pickup, on-the-way or delivered.', 1.22, 6.46, 11.25, 0.4, { size: 8.7, bold: true, color: C.WHITE, valign: 'middle' });

  notes(s, 'This is the delivery partner portal. The rider must first have an approved DeliveryPartner profile. Only then can the rider switch online. When a restaurant marks an order ready, the backend finds the first rider who is approved, online and has no current order. It sets that rider as the order\'s deliveryPartner and sends a notification. The rider dashboard shows pickup and drop addresses, customer phone number and action buttons. The rider marks picked up, then on the way, then delivered. The backend checks that the order actually belongs to this rider, so another rider cannot update it. On delivery, ₹40 is added to total earnings, the rider becomes free for the next order, COD is treated as paid, and loyalty processing runs.');
}

// ============================================================ SLIDE 13
{
  const s = pptx.addSlide();
  s.background = { color: C.BG };
  header(s, 13, '12 · ADMIN PANEL', 'Administrator control of the whole platform', 'One console for approvals, users, catalogue, orders, donations, offers, loyalty and reports.');
  footer(s);

  rect(s, 0.62, 1.64, 6.55, 4.12, C.WHITE, { line: C.BORDER, r: 0.08 });
  s.addImage({ path: screen('17-admin-dashboard'), x: 0.69, y: 1.71, w: 6.41, h: 4.01 });
  pill(s, 'ACTUAL UI · ADMIN DASHBOARD', 0.79, 1.81, 1.95, 0.25, C.NAVY, C.WHITE, { size: 6.5, spacing: 0.5 });
  t(s, 'Live snapshot: 51 users · 26 restaurants · 25 orders · ₹5,681 order value · 9 delivery partners.', 0.64, 5.88, 6.45, 0.2, { size: 7.9, italic: true, color: C.MUTED });

  const admin = [
    ['badge-check', 'Approvals', 'Restaurant approvals and delivery-partner approvals sit in dedicated queues.'],
    ['users', 'Users & access', 'Inspect, edit, block or unblock accounts and manage user records.'],
    ['utensils-crossed', 'Catalogue & orders', 'Dishes, categories, all orders, offers and the "Deal of the Day" configuration.'],
    ['heart-handshake', 'Donations', 'Monitor donation listings and claims across the platform.'],
    ['gift', 'Rewards & loyalty', 'Settings, customers, transactions, vouchers, referrals and point adjustments.'],
    ['chart-column', 'Reports & settings', 'Platform reports and settings pages for overall operations.'],
  ];
  admin.forEach(([ic, title, body], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 7.42 + col * 2.68, y = 1.64 + row * 1.48;
    rect(s, x, y, 2.58, 1.36, C.WHITE, { line: C.BORDER, r: 0.09 });
    iconCircle(s, ic, x + 0.15, y + 0.14, 0.36, C.ORANGE_SOFT, 'orange', 0.2);
    t(s, title, x + 0.15, y + 0.55, 2.28, 0.2, { size: 9.6, bold: true, color: C.NAVY });
    t(s, body, x + 0.15, y + 0.77, 2.3, 0.54, { size: 7.5, color: C.MUTED, lsm: 1.06 });
  });

  rect(s, 0.62, 6.38, 12.1, 0.52, C.ORANGE_SOFT, { line: 'FFD0B3', r: 0.08 });
  icon(s, 'shield-check', 'orange', 0.82, 6.5, 0.26);
  t(s, 'Admin pages live under /admin/*. Admin APIs are protected by JWT authentication and restrictTo("admin"); public registration cannot create an admin.', 1.22, 6.46, 11.25, 0.4, { size: 8.7, bold: true, color: '8A3A08', valign: 'middle' });

  notes(s, 'The administrator is the platform owner role. The screenshot shows the live admin dashboard: 51 users, 26 restaurants, 25 orders, ₹5,681 total order value, 9 delivery partners and 3 pending approvals at that moment. The left menu shows the full scope: users, restaurants, approvals, delivery partners and partner approvals, dishes, categories, orders, offers, donations, rewards and loyalty, deal of the day, reports and settings. The six cards on the right group these into functions. For example, a new restaurant cannot appear to customers until an admin approves it, and a rider cannot go online until the rider profile is approved. Admin APIs are protected on the server by the admin role check, so a customer or owner token cannot call them.');
}

// ============================================================ SLIDE 14
{
  const s = pptx.addSlide();
  s.background = { color: C.BG };
  header(s, 14, '13 · FOOD DONATION MODULE', 'Food for Everyone: turning surplus into shared meals', 'A simple listing-and-claim flow that reduces wastage and rewards completed donations.');
  footer(s);

  const flow = [
    ['01', 'Donor lists surplus', 'Food name, quantity + unit, veg/non-veg, pickup address, availability window, contact and optional image.'],
    ['02', 'Listed as available', 'The donation appears on the public Food for Everyone page for nearby people to see.'],
    ['03', 'Nearby user claims', 'Claim is atomic: only one user can move available → claimed; a DonationClaim is created.'],
    ['04', 'Handover completed', 'The donor or an admin marks the donation completed; the claim is also marked completed.'],
    ['05', 'Reward credited once', '10 BiteRush points (admin-configurable) are credited after completion.'],
  ];
  flow.forEach(([n, title, body], i) => {
    const x = 0.62 + i * 2.44, y = 1.64;
    rect(s, x, y, 2.28, 1.32, C.WHITE, { line: C.BORDER, r: 0.09 });
    t(s, n, x + 0.14, y + 0.12, 0.35, 0.2, { size: 8.6, bold: true, color: C.ORANGE });
    t(s, title, x + 0.14, y + 0.34, 2.0, 0.22, { size: 9.6, bold: true, color: C.NAVY });
    t(s, body, x + 0.14, y + 0.61, 2.02, 0.66, { size: 7.5, color: C.MUTED, lsm: 1.08 });
    if (i < flow.length - 1) arrowRight(s, x + 2.3, y + 0.35, 0.12, C.ORANGE, 1.1);
  });

  s.addImage({ path: screen('04-donation'), x: 0.62, y: 3.18, w: 6.28, h: 3.72 });
  rect(s, 0.62, 3.18, 6.28, 3.72, C.NAVY, { shape: pptx.ShapeType.rect, transparency: 100, line: C.BORDER, lw: 0.75 });
  pill(s, 'ACTUAL UI · FOOD FOR EVERYONE', 0.76, 3.3, 2.05, 0.25, C.NAVY, C.WHITE, { size: 6.6, spacing: 0.5 });

  rect(s, 7.12, 3.1, 5.6, 1.82, C.WHITE, { line: C.BORDER, r: 0.09 });
  iconCircle(s, 'shield-check', 7.3, 3.28, 0.4, C.ORANGE_SOFT, 'orange', 0.22);
  t(s, 'How double-claiming is prevented', 7.84, 3.25, 4.65, 0.22, { size: 11.2, bold: true, color: C.NAVY });
  const checks = [
    'Atomic update: findOneAndUpdate({ status: "available" } → "claimed").',
    'One DonationClaim is stored with donation, claimant, status and message.',
    'Only the donor or an admin can mark the donation completed.',
  ];
  checks.forEach((c, i) => {
    const y = 3.66 + i * 0.37;
    s.addShape(pptx.ShapeType.ellipse, { x: 7.34, y: y + 0.065, w: 0.07, h: 0.07, fill: { color: C.GREEN }, line: NONE });
    t(s, c, 7.52, y, 5.0, 0.36, { size: 8.4, color: C.TEXT, lsm: 1.05 });
  });

  rect(s, 7.12, 5.07, 5.6, 1.8, C.NAVY, { line: C.NAVY, r: 0.09 });
  t(s, 'DATA & LIFECYCLE', 7.34, 5.22, 2.2, 0.2, { size: 7.4, bold: true, color: C.ORANGE2, spacing: 1.3 });
  t(s, 'pending  →  available  →  claimed  →  completed', 7.34, 5.46, 5.1, 0.25, { size: 11.4, bold: true, color: C.WHITE });
  t(s, 'Donation: donor, foodName, quantity, unit, foodType, pickupAddress, availableFrom/Till, status, claimedBy.', 7.34, 5.84, 5.12, 0.4, { size: 7.9, color: 'C7D5E6', lsm: 1.08 });
  t(s, 'Current snapshot: 5 donations  ·  2 donation claims  ·  donation reward default = 10 points.', 7.34, 6.4, 5.1, 0.28, { size: 8.0, bold: true, color: C.ORANGE2 });

  notes(s, 'Food for Everyone is our social-impact module. The idea is simple: if a family, restaurant or event has surplus food, they list it with quantity, type, pickup address, contact number and the time window when it can be collected. It appears on the public donation page. A nearby user can claim it. The claim operation is atomic: the database update only succeeds if the donation is still available, so two users cannot claim the same food at the same time. A DonationClaim record tracks who claimed it. When the donor or an admin marks it completed, the claimant record is completed and 10 points are credited once. In our current database there are 5 donations and 2 claims.');
}

// ============================================================ SLIDE 15
{
  const s = pptx.addSlide();
  s.background = { color: C.BG };
  header(s, 15, '14 · CART & ORDER MANAGEMENT', 'Cart and order management', 'From item selection to a tracked, payable order with a complete history.');
  footer(s);

  const shots = [
    ['10-cart', 'CART  ·  /cart'],
    ['11-checkout', 'CHECKOUT  ·  /checkout'],
  ];
  shots.forEach(([name, label], i) => {
    const x = 0.62 + i * 6.11;
    s.addImage({ path: screen(name), x, y: 1.64, w: 5.9, h: 3.69 });
    rect(s, x, 1.64, 5.9, 3.69, C.WHITE, { shape: pptx.ShapeType.rect, line: C.BORDER, lw: 0.75, transparency: 100 });
    pill(s, label, x + 0.12, 1.76, 1.65, 0.25, C.NAVY, C.WHITE, { size: 6.5, spacing: 0.5 });
  });

  const info = [
    ['shopping-cart', 'Cart logic', 'One restaurant per cart; quantity controls; coupon applied on the cart; subtotal, delivery fee and discount produce the total.'],
    ['credit-card', 'Checkout & payment', 'Saved address is selected; payment is COD or simulated online; POST /api/orders creates a BR-numbered order with initial history.'],
    ['list-checks', 'Order management', 'Statuses: pending, confirmed, preparing, ready, picked_up, on_the_way, delivered, cancelled. Cancel is allowed only before preparation.'],
  ];
  info.forEach(([ic, title, body], i) => {
    const x = 0.62 + i * 4.08, y = 5.5;
    rect(s, x, y, 3.96, 1.4, C.WHITE, { line: C.BORDER, r: 0.09 });
    iconCircle(s, ic, x + 0.16, y + 0.16, 0.36, C.ORANGE_SOFT, 'orange', 0.2);
    t(s, title, x + 0.62, y + 0.15, 3.15, 0.22, { size: 10.2, bold: true, color: C.NAVY });
    t(s, body, x + 0.16, y + 0.55, 3.62, 0.76, { size: 8.1, color: C.MUTED, lsm: 1.08 });
  });

  notes(s, 'This slide covers cart and order management. On the left is the real cart page, and on the right is the checkout page. The cart belongs to one restaurant at a time, which keeps delivery and pricing simple. Each item stores the dish reference, name, price, image and quantity. Coupons are validated on the cart and the total is subtotal plus delivery fee minus discount. At checkout the customer picks a saved address and payment method. When the order is created, the backend generates an order number such as BR000022, copies the cart items into the order, stores the delivery address and payment details, and adds the first status-history entry. Orders can be cancelled only while they are pending or confirmed. After that, the order must follow the kitchen and rider workflow.');
}

// ============================================================ SLIDE 16
{
  const s = pptx.addSlide();
  s.background = { color: C.BG };
  header(s, 16, '15 · ORDER TRACKING SYSTEM', 'Order tracking: seven visible steps', 'Each status change is saved in statusHistory and shown to the customer on one timeline.');
  footer(s);

  const steps = [
    ['1', 'Order Placed', 'pending'],
    ['2', 'Confirmed', 'confirmed'],
    ['3', 'Preparing Food', 'preparing'],
    ['4', 'Ready for Pickup', 'ready'],
    ['5', 'Picked Up', 'picked_up'],
    ['6', 'On the Way', 'on_the_way'],
    ['7', 'Delivered', 'delivered'],
  ];
  const startX = 1.18, gap = 1.83;
  rect(s, startX, 2.03, gap * 6, 0.04, C.ORANGE3, { shape: pptx.ShapeType.rect });
  rect(s, startX, 2.03, gap * 6, 0.04, C.ORANGE, { shape: pptx.ShapeType.rect });
  steps.forEach(([n, label, code], i) => {
    const cx = startX + i * gap;
    s.addShape(pptx.ShapeType.ellipse, { x: cx - 0.22, y: 1.83, w: 0.44, h: 0.44, fill: { color: C.ORANGE }, line: { color: C.WHITE, width: 2 } });
    t(s, n, cx - 0.22, 1.92, 0.44, 0.25, { size: 11.5, bold: true, color: C.WHITE, align: 'center' });
    t(s, label, cx - 0.86, 2.38, 1.72, 0.24, { size: 9.6, bold: true, color: C.NAVY, align: 'center' });
    t(s, code, cx - 0.86, 2.63, 1.72, 0.18, { size: 7.1, color: C.ORANGE, align: 'center', mono: true });
  });

  s.addImage({ path: screen('09-order-tracking'), x: 0.62, y: 3.02, w: 6.2, h: 3.88 });
  rect(s, 0.62, 3.02, 6.2, 3.88, C.WHITE, { shape: pptx.ShapeType.rect, line: C.BORDER, lw: 0.75, transparency: 100 });
  pill(s, 'ACTUAL UI · ORDER BR000022', 0.76, 3.14, 1.95, 0.25, C.NAVY, C.WHITE, { size: 6.5, spacing: 0.5 });

  const blocks = [
    ['user-check', 'Who moves the status', 'Owner: pending → confirmed → preparing → ready.  Rider: picked_up → on_the_way → delivered.  Customer: cancel only while pending or confirmed.'],
    ['file-text', 'What is saved on every step', 'Order.statusHistory stores { status, timestamp, note }; the current status, delivery partner, actualDeliveryTime and a customer notification are updated.'],
    ['gift', 'When the order is delivered', 'COD payment becomes paid; the rider earns ₹40; the backend calls loyaltyService to credit eligible points, streak milestones and referral rewards.'],
  ];
  blocks.forEach(([ic, title, body], i) => {
    const y = 3.02 + i * 1.32;
    rect(s, 7.05, y, 5.67, 1.2, C.WHITE, { line: C.BORDER, r: 0.09 });
    iconCircle(s, ic, 7.22, y + 0.17, 0.4, C.ORANGE_SOFT, 'orange', 0.22);
    t(s, title, 7.76, y + 0.14, 4.75, 0.22, { size: 11, bold: true, color: C.NAVY });
    t(s, body, 7.76, y + 0.4, 4.78, 0.7, { size: 8.2, color: C.MUTED, lsm: 1.1 });
  });

  notes(s, 'Order tracking is one of the most visible parts of BiteRush. We use seven statuses: pending, confirmed, preparing, ready, picked_up, on_the_way and delivered. On the timeline, every step shows the time it happened. The screenshot is from real order BR000022, which was delivered to Priya Desai. Behind the timeline, the order document stores a statusHistory array. Every time a status changes, the backend pushes the status, timestamp and note, and also sends a notification to the customer. The restaurant owner moves the first four steps, and the delivery partner moves the last three. If the customer wants to cancel, it is allowed only at pending or confirmed stage. When the order reaches delivered, the backend marks COD as paid, adds ₹40 to the rider and runs the loyalty rewards logic.');
}

// ============================================================ SLIDE 17
{
  const s = pptx.addSlide();
  s.background = { color: C.BG };
  header(s, 17, '16 · REWARDS & LOYALTY SYSTEM', 'BiteRush Rewards: weekly habits, real incentives', 'Order, earn, enjoy, repeat — configured by LoyaltySettings and processed only on delivered, paid orders.');
  footer(s);

  const milestones = [
    ['WEEK 01', '10 BiteRush Points', '10 points added to the wallet after one qualifying week.', 'gift'],
    ['WEEK 02', 'Free Delivery Voucher', 'Delivery fee waived on the next qualifying order.', 'truck'],
    ['WEEK 03', '₹75 Discount Voucher', 'Flat ₹75 off the next qualifying order.', 'ticket'],
    ['WEEK 04', 'Free Dish or ₹150 Off', 'Choose a free dish voucher or a ₹150 discount voucher.', 'utensils'],
  ];
  milestones.forEach(([week, title, body, ic], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 0.62 + col * 3.63, y = 1.64 + row * 1.4;
    rect(s, x, y, 3.48, 1.27, C.WHITE, { line: C.BORDER, r: 0.09 });
    rect(s, x, y, 0.065, 1.27, i === 3 ? C.NAVY : C.ORANGE, { shape: pptx.ShapeType.rect });
    pill(s, week, x + 0.18, y + 0.14, 0.78, 0.24, i === 3 ? C.NAVY : C.ORANGE, C.WHITE, { size: 6.5, spacing: 0.9 });
    iconCircle(s, ic, x + 2.91, y + 0.16, 0.38, C.ORANGE_SOFT, 'orange', 0.21);
    t(s, title, x + 0.18, y + 0.48, 2.8, 0.24, { size: 11.8, bold: true, color: C.NAVY });
    t(s, body, x + 0.18, y + 0.77, 3.12, 0.42, { size: 8.0, color: C.MUTED, lsm: 1.08 });
  });

  rect(s, 0.62, 4.58, 7.11, 0.96, C.NAVY, { line: C.NAVY, r: 0.09 });
  t(s, 'QUALIFYING ORDER', 0.82, 4.72, 1.6, 0.2, { size: 7.2, bold: true, color: C.ORANGE2, spacing: 1.2 });
  t(s, 'Delivered  +  paid  +  (subtotal − discount) ≥ ₹199', 0.82, 4.95, 6.55, 0.24, { size: 11.8, bold: true, color: C.WHITE });
  t(s, 'One qualifying order keeps a week alive. Weeks run Monday to Sunday in IST.', 0.82, 5.23, 6.5, 0.18, { size: 7.7, color: 'B9C8DA' });

  rect(s, 0.62, 5.68, 7.11, 0.82, C.WHITE, { line: C.BORDER, r: 0.09 });
  icon(s, 'shield-check', 'orange', 0.8, 5.9, 0.34);
  t(s, 'Credited once, not twice', 1.28, 5.82, 2.6, 0.2, { size: 9.2, bold: true, color: C.NAVY });
  t(s, 'Every earn or redeem is a RewardTransaction with a unique reference key, so replaying a delivery cannot double-credit points or vouchers.', 1.28, 6.04, 6.25, 0.38, { size: 7.8, color: C.MUTED, lsm: 1.06 });

  s.addImage({ path: screen('07-rewards'), x: 7.95, y: 1.64, w: 4.77, h: 2.98 });
  rect(s, 7.95, 1.64, 4.77, 2.98, C.WHITE, { shape: pptx.ShapeType.rect, line: C.BORDER, lw: 0.75, transparency: 100 });
  pill(s, 'ACTUAL UI · REWARDS', 8.07, 1.75, 1.45, 0.24, C.NAVY, C.WHITE, { size: 6.4, spacing: 0.5 });

  rect(s, 7.95, 4.78, 4.77, 1.72, C.WHITE, { line: C.BORDER, r: 0.09 });
  iconCircle(s, 'users', 8.12, 4.94, 0.42, C.ORANGE_SOFT, 'orange', 0.23);
  t(s, 'Refer & Earn: ₹50 after a friend\'s first qualifying order', 8.64, 4.92, 3.9, 0.42, { size: 10.6, bold: true, color: C.NAVY, lsm: 1.03 });
  t(s, 'The friend gets a ₹50 welcome voucher; the referrer gets a ₹50 voucher plus 50 bonus points, after the friend\'s first delivered, paid order of ₹199 or more.', 8.12, 5.42, 4.42, 0.62, { size: 8.0, color: C.MUTED, lsm: 1.09 });
  t(s, 'Also: 100 points → ₹30 coupon  ·  birthday voucher  ·  4-week completion bonus', 8.12, 6.12, 4.45, 0.28, { size: 7.7, bold: true, color: C.ORANGE });

  t(s, 'Default values from LoyaltySettings: 5 points per ₹100 eligible spend  ·  first order +20  ·  4-week completion +50  ·  100 points → ₹30  ·  donation +10  ·  birthday ₹100 voucher.', 0.62, 6.64, 12.1, 0.26, { size: 7.9, italic: true, color: C.MUTED });

  notes(s, 'BiteRush Rewards is our customer engagement system. A week is qualified when the customer has a delivered, paid order with eligible amount of at least ₹199. The first week gives 10 BiteRush points. Two consecutive weeks give a free delivery voucher. Three weeks give a ₹75 discount voucher. Four weeks give a choice: a free dish or a ₹150 discount voucher. The rules are stored in the LoyaltySettings collection, so the admin can change them. Points are also earned at 5 points per ₹100 spent, and 100 points can be redeemed for a ₹30 coupon. The referral rule is ₹50: after a friend\'s first qualifying order, both the friend and the referrer get a ₹50 voucher, and the referrer also gets 50 bonus points. To avoid double credit, each reward transaction has a unique reference key.');
}

// ============================================================ SLIDE 18
{
  const s = pptx.addSlide();
  s.background = { color: C.BG };
  header(s, 18, '17 · DATABASE DESIGN', 'MongoDB data model and relationships', '19 collections in the biterush database; references are ObjectId fields resolved with Mongoose populate().');
  footer(s);

  const statPills = ['19 collections', '51 users', '26 restaurants', '250 dishes', '25 orders', '9 riders', '5 donations'];
  statPills.forEach((p, i) => {
    const x = 0.62 + i * 1.735;
    pill(s, p, x, 1.56, 1.65, 0.28, i === 0 ? C.NAVY : C.WHITE, i === 0 ? C.WHITE : C.NAVY, { size: 7.6, bold: true, line: i === 0 ? null : C.BORDER, spacing: 0 });
  });

  const chains = [
    {
      tag: 'CATALOGUE',
      boxes: [
        ['User', 'role: restaurant_owner', 'owner'],
        ['Restaurant', 'owner → User; isApproved', '1 : *'],
        ['Dish', 'restaurant → Restaurant', '1 : *'],
        ['Category', 'name, slug', '* : 1'],
      ],
      labels: ['owns', 'has', 'in'],
    },
    {
      tag: 'ORDERING',
      boxes: [
        ['User', 'role: customer', 'customer'],
        ['Order', 'restaurant → Restaurant; items[ ]', '1 : *'],
        ['DeliveryPartner', 'user → User; isOnline', '* : 0..1'],
        ['User', 'rider account', '1 : 1'],
      ],
      labels: ['places', 'assigned', 'linked'],
    },
    {
      tag: 'DONATION',
      boxes: [
        ['User', 'donor', 'donor'],
        ['Donation', 'quantity, unit, status', '1 : *'],
        ['DonationClaim', 'claimant → User', '1 : *'],
        ['User', 'claimant', '* : 1'],
      ],
      labels: ['creates', 'claims', 'by'],
    },
    {
      tag: 'REWARDS',
      boxes: [
        ['User', 'referralCode, rewardPoints', 'referrer'],
        ['Referral', 'referee → User', '1 : *'],
        ['Order', 'delivered & paid', '* : 0..1'],
        ['RewardTransaction', 'points: earn / redeem', '1 : *'],
      ],
      labels: ['refers', 'via order', 'credits'],
    },
  ];

  chains.forEach((chain, r) => {
    const y = 2.0 + r * 0.96;
    rect(s, 0.62, y, 1.42, 0.8, C.NAVY, { line: C.NAVY, r: 0.08 });
    t(s, chain.tag, 0.62, y + 0.31, 1.42, 0.2, { size: 7.2, bold: true, color: C.WHITE, align: 'center', spacing: 1.0 });
    chain.boxes.forEach((b, i) => {
      const x = 2.22 + i * 2.67;
      rect(s, x, y, 2.2, 0.8, C.WHITE, { line: C.BORDER, r: 0.08 });
      rect(s, x, y, 0.055, 0.8, C.ORANGE, { shape: pptx.ShapeType.rect });
      t(s, b[0], x + 0.15, y + 0.11, 1.95, 0.2, { size: 9.4, bold: true, color: C.NAVY, mono: b[0] === b[0].toLowerCase() ? true : false });
      t(s, b[1], x + 0.15, y + 0.34, 1.95, 0.2, { size: 6.9, color: C.MUTED });
      t(s, b[2], x + 0.15, y + 0.55, 1.95, 0.18, { size: 6.5, color: C.ORANGE, mono: true });
      if (i < 3) {
        const ax = x + 2.23;
        s.addShape(pptx.ShapeType.line, { x: ax, y: y + 0.5, w: 0.38, h: 0, line: { color: C.ORANGE, width: 1.4, beginArrowType: 'none', endArrowType: 'triangle' } });
        t(s, chain.labels[i], ax - 0.12, y + 0.26, 0.64, 0.18, { size: 6.0, bold: true, color: 'B45309', align: 'center' });
      }
    });
  });

  const groups = [
    ['Identity & catalogue', 'users  ·  addresses  ·  restaurants  ·  deliverypartners  ·  categories  ·  dishes'],
    ['Ordering', 'carts  ·  orders  ·  coupons  ·  dailydeals  ·  reviews'],
    ['Donation', 'donations  ·  donationclaims'],
    ['Rewards & engagement', 'rewardtransactions  ·  rewardvouchers  ·  referrals  ·  loyaltysettings  ·  milestonegrants  ·  notifications'],
  ];
  groups.forEach(([title, names], i) => {
    const x = 0.62 + i * 3.07, y = 5.94;
    rect(s, x, y, 2.93, 0.9, C.WHITE, { line: C.BORDER, r: 0.08 });
    rect(s, x, y, 0.055, 0.9, i === 3 ? C.ORANGE : C.NAVY, { shape: pptx.ShapeType.rect });
    t(s, title, x + 0.15, y + 0.1, 2.65, 0.19, { size: 8.3, bold: true, color: C.NAVY });
    t(s, names, x + 0.15, y + 0.31, 2.67, 0.53, { size: 6.9, color: C.MUTED, mono: true, lsm: 1.1 });
  });
  t(s, 'All schemas use { timestamps: true }.  Carts, items, addresses and statusHistory are embedded; users, restaurants, dishes, orders and claims are referenced by ObjectId.', 0.62, 6.93, 12.1, 0.16, { size: 7.3, italic: true, color: C.MUTED2 });

  notes(s, 'BiteRush uses MongoDB, which stores data as documents. Our database has 19 collections. This diagram shows the most important relationships. In the catalogue row, a restaurant owner is a User, a Restaurant points to its owner, each Dish points to a Restaurant and a Category. In the ordering row, a customer places Orders, an Order stores its restaurant reference inside the document, and at most one DeliveryPartner is assigned; that rider profile is linked one-to-one with a User. In the donation row, a donor creates a Donation, and claims are stored in DonationClaim. In rewards, a Referral connects a referrer and a referee to the qualifying Order, and RewardTransaction stores each point credit or debit. The four boxes at the bottom list all 19 collections. We use ObjectId references with ref for shared entities, and embedded objects for things like order items and status history.');
}

// ============================================================ SLIDE 19
{
  const s = pptx.addSlide();
  s.background = { color: C.BG };
  header(s, 19, '18 · IMPORTANT DATABASE COLLECTIONS', 'Key collections and real field names', 'Three core schemas, shown with fields copied from the Mongoose models in server/models.');
  footer(s);

  const tables = [
    {
      name: 'users', count: '51 records', model: 'server/models/User.js',
      rows: [
        ['_id', 'ObjectId', 'Primary key'],
        ['name', 'String', 'required, trimmed'],
        ['email', 'String', 'unique, lowercase'],
        ['password', 'String', 'bcrypt hash; select:false'],
        ['role', 'String', 'customer / restaurant_owner / delivery_partner / admin'],
        ['rewardPoints', 'Number', 'current point balance'],
        ['referralCode', 'String', 'unique, sparse, uppercase'],
        ['favouriteRestaurants', '[ObjectId]', 'ref: Restaurant'],
      ],
    },
    {
      name: 'restaurants', count: '26 records', model: 'server/models/Restaurant.js',
      rows: [
        ['_id', 'ObjectId', 'Primary key'],
        ['owner', 'ObjectId', 'ref: User (required)'],
        ['name', 'String', 'required, trimmed'],
        ['cuisineType', '[String]', 'e.g. ["Gujarati", "Thali"]'],
        ['address', 'Object', 'line1, line2, area, city, pincode, coordinates'],
        ['isApproved', 'Boolean', 'default false; admin approval'],
        ['isActive', 'Boolean', 'default true; kitchen open'],
        ['avgRating', 'Number', '0–5, updated by reviews'],
      ],
    },
    {
      name: 'orders', count: '25 records', model: 'server/models/Order.js',
      rows: [
        ['orderNumber', 'String', 'unique; auto "BR" + 6 digits'],
        ['customer', 'ObjectId', 'ref: User (required)'],
        ['restaurant', 'ObjectId', 'ref: Restaurant (required)'],
        ['deliveryPartner', 'ObjectId', 'ref: DeliveryPartner; default null'],
        ['items', '[Object]', 'dish, name, price, qty, image'],
        ['status', 'String', 'pending … delivered, cancelled'],
        ['payment', 'Object', 'method: cod | online; status: pending | paid | failed'],
        ['total', 'Number', 'required'],
        ['statusHistory', '[Object]', 'status, timestamp, note'],
      ],
    },
  ];

  tables.forEach((tb, idx) => {
    const x = 0.62 + idx * 4.08, y = 1.63, w = 3.96, h = 5.12;
    rect(s, x, y, w, h, C.WHITE, { line: C.BORDER, r: 0.09 });
    rect(s, x, y, w, 0.58, C.NAVY, { line: C.NAVY, r: 0.09 });
    rect(s, x, y + 0.46, w, 0.12, C.NAVY, { shape: pptx.ShapeType.rect });
    t(s, tb.name, x + 0.16, y + 0.12, 1.9, 0.26, { size: 12.2, bold: true, color: C.WHITE, mono: true });
    pill(s, tb.count, x + w - 1.13, y + 0.16, 0.98, 0.25, C.ORANGE, C.WHITE, { size: 6.7, spacing: 0.2 });
    t(s, tb.model, x + 0.16, y + 0.65, 3.6, 0.18, { size: 6.9, color: C.MUTED2, mono: true });

    const rowH = tb.rows.length > 8 ? 0.385 : 0.415;
    const tableRows = [
      [
        { text: 'Field', options: { bold: true, color: C.WHITE, fill: { color: C.NAVY3 }, fontSize: 7.6 } },
        { text: 'Type', options: { bold: true, color: C.WHITE, fill: { color: C.NAVY3 }, fontSize: 7.6 } },
        { text: 'Notes / reference', options: { bold: true, color: C.WHITE, fill: { color: C.NAVY3 }, fontSize: 7.6 } },
      ],
      ...tb.rows.map((r, i) => [
        { text: r[0], options: { bold: true, color: 'B45309', fill: { color: i % 2 ? 'F5F8FB' : C.WHITE }, fontSize: r[0].length > 15 ? 6.0 : 6.9, fontFace: MONO } },
        { text: r[1], options: { color: C.NAVY, fill: { color: i % 2 ? 'F5F8FB' : C.WHITE }, fontSize: 6.9 } },
        { text: r[2], options: { color: C.MUTED, fill: { color: i % 2 ? 'F5F8FB' : C.WHITE }, fontSize: 6.9 } },
      ]),
    ];
    s.addTable(tableRows, {
      x: x + 0.13, y: y + 0.93, w: w - 0.26, colW: [1.0, 0.64, 2.06], rowH: [0.28, ...Array(tb.rows.length).fill(rowH)],
      fontFace: FONT, margin: 0.035, border: { type: 'solid', color: C.BORDER, pt: 0.5 }, valign: 'middle', autoPage: false,
    });
  });

  t(s, 'Inspect all 19 schemas in server/models  ·  every schema uses { timestamps: true }  ·  embedded items and address avoid unnecessary joins.', 0.62, 6.85, 12.1, 0.18, { size: 7.8, italic: true, color: C.MUTED });

  notes(s, 'On this slide we show three important collections with real field names from the Mongoose models. The users collection stores name, email, a bcrypt-hashed password that is hidden by default, role, reward points, referral code and favourite restaurants. The restaurants collection stores the owner reference, name, cuisines, address object, approval flags and average rating. The orders collection is the most important one for the workflow: it stores a unique order number, customer and restaurant references, an optional delivery partner, an embedded items array, the current status, payment method and status, total, and the statusHistory array. For example, order BR000022 is one document in this collection. Embedded objects like items and address are stored inside the parent document, while shared entities are referenced with ObjectId.');
}

// ============================================================ SLIDE 20
{
  const s = pptx.addSlide();
  s.background = { color: C.BG };
  header(s, 20, '19 · API & BACKEND FUNCTIONALITY', 'REST APIs: the bridge between React and MongoDB', 'Controllers receive requests, apply business rules through Mongoose and return one JSON envelope.');
  footer(s);

  t(s, 'Request lifecycle', 0.62, 1.62, 3.5, 0.26, { size: 11.8, bold: true, color: C.NAVY });
  const life = [
    ['User action', 'A component calls a client service, e.g. orderService.create().'],
    ['Axios request', 'Base URL /api; interceptor adds "Authorization: Bearer <token>".'],
    ['Route + guards', 'Express route → protect() verifies JWT → restrictTo(role) checks permission.'],
    ['Controller + model', 'Business rules run; Mongoose reads or writes MongoDB (or calls loyaltyService).'],
    ['JSON response', 'Envelope: { success, statusCode, message, data } → React updates state.'],
  ];
  life.forEach(([title, body], i) => {
    const y = 2.0 + i * 0.78;
    if (i < life.length - 1) rect(s, 0.83, y + 0.28, 0.015, 0.52, 'F1C7AA', { shape: pptx.ShapeType.rect });
    s.addShape(pptx.ShapeType.ellipse, { x: 0.68, y: y + 0.03, w: 0.3, h: 0.3, fill: { color: i === 4 ? C.NAVY : C.ORANGE }, line: NONE });
    t(s, String(i + 1), 0.68, y + 0.073, 0.3, 0.2, { size: 9, bold: true, color: C.WHITE, align: 'center' });
    t(s, title, 1.12, y, 3.3, 0.2, { size: 9.9, bold: true, color: C.NAVY });
    t(s, body, 1.12, y + 0.21, 3.3, 0.48, { size: 8.0, color: C.MUTED, lsm: 1.08 });
  });

  const eps = [
    ['POST', '/api/auth/register', 'Create a customer, owner or delivery-partner account'],
    ['POST', '/api/auth/login', 'Verify credentials; return JWT and role'],
    ['GET', '/api/restaurants', 'List approved restaurants with filters and search'],
    ['GET', '/api/dishes/restaurant/:restaurantId', 'Load the menu for one restaurant'],
    ['POST', '/api/cart/add', 'Add a dish to the customer\'s cart'],
    ['POST', '/api/orders', 'Place an order from cart, address and payment method'],
    ['PUT', '/api/orders/:id/status', 'Owner updates order status with transition checks'],
    ['PUT', '/api/delivery/orders/:orderId/accept', 'Assigned rider marks the order picked up'],
    ['POST', '/api/donations/:id/claim', 'Atomically claim an available food donation'],
    ['GET', '/api/rewards/dashboard', 'Return streak, wallet, vouchers and referral data'],
    ['GET', '/api/admin/dashboard', 'Return platform totals and recent activity'],
  ];
  const methodFill = { POST: C.ORANGE, GET: C.NAVY, PUT: 'B45309' };
  const tableRows = [
    [
      { text: 'Method', options: { bold: true, color: C.WHITE, fill: { color: C.NAVY }, fontSize: 7.8 } },
      { text: 'Endpoint', options: { bold: true, color: C.WHITE, fill: { color: C.NAVY }, fontSize: 7.8 } },
      { text: 'Purpose', options: { bold: true, color: C.WHITE, fill: { color: C.NAVY }, fontSize: 7.8 } },
    ],
    ...eps.map((r, i) => [
      { text: r[0], options: { bold: true, color: C.WHITE, fill: { color: methodFill[r[0]] }, fontSize: 7.4, align: 'center', fontFace: MONO } },
      { text: r[1], options: { color: 'B45309', fill: { color: i % 2 ? 'F2F6FA' : C.WHITE }, fontSize: 7.6, fontFace: MONO, bold: true } },
      { text: r[2], options: { color: C.TEXT, fill: { color: i % 2 ? 'F2F6FA' : C.WHITE }, fontSize: 7.7 } },
    ]),
  ];
  s.addTable(tableRows, {
    x: 4.68, y: 1.64, w: 8.04, colW: [0.72, 3.0, 4.32], rowH: [0.3, ...Array(eps.length).fill(0.335)],
    fontFace: FONT, margin: 0.04, border: { type: 'solid', color: C.BORDER, pt: 0.5 }, valign: 'middle', autoPage: false,
  });
  t(s, '11 of the project\'s real endpoints · 16 route modules are mounted in server.js · 16 client service files call them through one Axios instance.', 4.7, 5.9, 8.0, 0.18, { size: 7.7, italic: true, color: C.MUTED });

  rect(s, 0.62, 6.14, 12.1, 0.78, C.NAVY, { line: C.NAVY, r: 0.08 });
  t(s, 'POST /api/auth/login', 0.84, 6.26, 2.2, 0.2, { size: 8.4, bold: true, color: C.ORANGE2, mono: true });
  t(s, '{ "email": "customer1@…", "password": "••••••••" }', 3.0, 6.26, 3.6, 0.2, { size: 7.7, color: 'D6E0EC', mono: true });
  t(s, '→  200', 7.05, 6.26, 0.7, 0.2, { size: 8.2, bold: true, color: '4ADE80', mono: true });
  t(s, '{ "success": true, "data": { "role": "customer", "token": "<jwt>" } }', 7.78, 6.26, 4.7, 0.2, { size: 7.6, color: 'D6E0EC', mono: true });
  t(s, 'Example request and response shape · credentials and token masked. Standard success envelope: { success, statusCode, message, data }.', 0.84, 6.56, 11.6, 0.2, { size: 7.4, italic: true, color: '9FB3CC' });

  notes(s, 'This slide explains how the frontend and backend communicate. The left column shows the request lifecycle. A React component calls a service function, for example orderService.create. Axios adds the base URL and the Bearer token. Express matches the route, runs protect to verify the JWT, and restrictTo to check the role. The controller runs the business logic and uses Mongoose to access MongoDB. Finally, the API returns a standard JSON envelope with success, statusCode, message and data, and React updates the page. The table on the right shows eleven real endpoints from the project, including login, restaurants, dishes, cart, orders, delivery, donations, rewards and admin dashboard. The bottom example shows the request and response shape for login. We masked the email, password and token for safety.');
}

// ============================================================ SLIDE 21
{
  const s = pptx.addSlide();
  s.background = { color: C.BG };
  header(s, 21, '20 · SECURITY & AUTHENTICATION', 'Security and authentication', 'Only measures present in the code are shown; this is an academic build, not a production-hardened system.');
  footer(s);

  const cards = [
    ['key-round', 'User authentication', 'JWT', [
      'Login checks email and password, then signs a token with the user id.',
      'Token expiry defaults to 7 days (JWT_EXPIRES_IN).',
      'Client sends Authorization: Bearer <token> on every protected call.',
    ]],
    ['lock', 'Password security', 'BCRYPTJS', [
      'A pre-save hook generates a salt (10 rounds) and hashes the password.',
      'password has select:false, so normal queries never return the hash.',
      'Change-password asks for the current password and uses bcrypt.compare.',
    ]],
    ['shield-check', 'Role-based access control', 'ROLES', [
      'User.role enum: customer, restaurant_owner, delivery_partner, admin.',
      'Public register allows only the first three roles — never admin.',
      'restrictTo() guards owner, rider and admin endpoints on the server.',
    ]],
    ['route', 'Protected routes & ownership', 'CLIENT + API', [
      'React ProtectedRoute redirects guests to /login and wrong roles to their dashboard.',
      'protect() rejects missing or invalid tokens and blocked accounts.',
      'Order read/cancel and rider updates check ownership before changing data.',
    ]],
    ['list-checks', 'Input validation', 'SCHEMA + CONTROLLER', [
      'Mongoose validators: required, unique, enum, min/max and regex for email and phone.',
      'Controllers check password length, dates, referral codes, vehicle details and status transitions.',
      'Invalid order transitions return a clear 400 error instead of corrupting status.',
    ]],
    ['package', 'Upload & account safety', 'MULTER + ADMIN', [
      'Multer accepts only jpeg, jpg, png, gif or webp files, with a 5 MB limit.',
      'Public registration cannot set isApproved or reward totals.',
      'Restaurants and riders stay inactive until an admin approves them.',
    ]],
  ];
  cards.forEach(([ic, title, tag, bullets], i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 0.62 + col * 4.08, y = 1.64 + row * 2.43;
    rect(s, x, y, 3.96, 2.25, C.WHITE, { line: C.BORDER, r: 0.1 });
    iconCircle(s, ic, x + 0.18, y + 0.18, 0.42, C.NAVY, 'orange', 0.23);
    t(s, title, x + 0.72, y + 0.16, 2.4, 0.22, { size: 11.3, bold: true, color: C.NAVY });
    t(s, tag, x + 0.72, y + 0.4, 2.2, 0.16, { size: 6.4, bold: true, color: C.ORANGE, spacing: 1.0 });
    bullets.forEach((b, bi) => {
      const by = y + 0.73 + bi * 0.48;
      s.addShape(pptx.ShapeType.ellipse, { x: x + 0.2, y: by + 0.06, w: 0.06, h: 0.06, fill: { color: C.ORANGE }, line: NONE });
      t(s, b, x + 0.34, by, 3.45, 0.46, { size: 7.8, color: C.TEXT, lsm: 1.06 });
    });
  });

  rect(s, 0.62, 6.62, 12.1, 0.4, C.NAVY, { line: C.NAVY, r: 0.08 });
  icon(s, 'circle-alert', 'orange', 0.82, 6.7, 0.23);
  t(s, 'Not claimed as implemented: real payment processing, email password reset, rate limiting or live GPS. Online payment and forgot-password are demo-only.', 1.16, 6.7, 11.35, 0.22, { size: 8.1, bold: true, color: C.WHITE });

  notes(s, 'Security is implemented in layers. First, authentication uses JWT: at login the backend checks the email and password and signs a token with the user id. Protected requests must send that token in the Authorization header. Second, passwords are never stored in plain text. A bcrypt pre-save hook hashes them with a salt of 10 rounds, and the password field is excluded from normal queries. Third, each user has a role. We enforce it on the frontend with ProtectedRoute and on the backend with protect and restrictTo. We also check ownership for actions such as viewing or cancelling an order and updating a delivery. Mongoose and controllers validate input, and Multer restricts uploads to image files up to 5 MB. At the bottom we list features not present in the code so that we do not overclaim.');
}

// ============================================================ SLIDE 22
{
  const s = pptx.addSlide();
  s.background = { color: C.NAVY };
  header(s, 22, '21 · COMPLETE PROJECT WORKFLOW', 'One real order, end to end: BR000022', 'Verified run: Priya Desai → Gujarati Thali House → Ramesh Kumar → delivered.', { dark: true });
  footer(s, true);

  const flow = [
    ['01', 'Customer visits Gujarati Thali House', 'Priya opens BiteRush and searches for the restaurant on CG Road. The menu loads from its dishes API.'],
    ['02', 'Selects food and adds to cart', 'She adds a dish to the cart and checks out. The order total becomes ₹623 with delivery fee included.'],
    ['03', 'Places the order', 'POST /api/orders creates BR000022 with status pending and the first statusHistory entry.'],
    ['04', 'Restaurant receives and confirms', 'The owner sees BR000022 in the owner portal, accepts it → confirmed, then starts cooking → preparing.'],
    ['05', 'Food is prepared and ready', 'The owner marks the order ready. BiteRush auto-assigns the first approved, online, idle rider: Ramesh Kumar.'],
    ['06', 'Delivery partner picks up', 'Ramesh opens the assigned order, marks picked_up, then on_the_way. Priya sees each change on her timeline.'],
    ['07', 'Order is delivered', 'Ramesh marks delivered. COD becomes paid, Ramesh earns ₹40, and the order becomes eligible for rewards.'],
    ['08', 'Customer completes the loop', 'Priya sees the full seven-step timeline, can rate the meal, and the order counts toward her weekly streak.'],
  ];
  flow.forEach(([n, title, body], i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 0.62 + col * 3.07, y = 1.66 + row * 2.08;
    rect(s, x, y, 2.93, 1.9, C.NAVY2, { line: i === 7 ? C.ORANGE : '2B4A72', lw: i === 7 ? 1.15 : 0.75, r: 0.1 });
    t(s, n, x + 0.18, y + 0.16, 0.55, 0.34, { size: 19, bold: true, color: C.ORANGE });
    if (col < 3) arrowRight(s, x + 2.95, y + 0.95, 0.1, C.ORANGE, 1.1);
    t(s, title, x + 0.18, y + 0.62, 2.6, 0.38, { size: 10.2, bold: true, color: C.WHITE, lsm: 1.0 });
    t(s, body, x + 0.18, y + 1.04, 2.6, 0.78, { size: 7.7, color: 'C3D1E2', lsm: 1.1 });
  });

  rect(s, 0.62, 5.94, 12.1, 0.78, C.NAVY2, { line: '3A6294', r: 0.09 });
  icon(s, 'badge-check', 'orange', 0.84, 6.16, 0.34);
  t(s, 'VERIFIED RUN  ·  BR000022', 1.32, 6.06, 3.4, 0.2, { size: 8.2, bold: true, color: C.ORANGE2, spacing: 1.2 });
  t(s, 'Customer Priya Desai  ·  Restaurant Gujarati Thali House  ·  Rider Ramesh Kumar  ·  Total ₹623  ·  Final status delivered  ·  All 7 history steps recorded', 1.32, 6.3, 11.15, 0.22, { size: 8.8, bold: true, color: C.WHITE });
  t(s, 'Source: verified quick-start workflow and role-guard checks documented in TEST_ACCOUNTS.md for this project.', 0.64, 6.9, 12.0, 0.16, { size: 7.3, italic: true, color: '9FB3CC' });

  notes(s, 'This slide is a complete, practical walkthrough using a real verified order, BR000022. Priya Desai logs in as a customer, opens Gujarati Thali House and adds a dish to the cart. The cart total is ₹623. She places the order and the backend creates BR000022 with status pending. The owner of Gujarati Thali House sees the order, accepts it, starts preparing, and marks it ready. At that moment BiteRush automatically assigns Ramesh Kumar, because he is approved, online and has no active order. Ramesh picks up the food, starts the trip and marks it delivered. Priya sees the seven-step timeline. The backend marks the COD payment as paid and adds ₹40 to Ramesh\'s earnings. Because the order is delivered, paid and above ₹199, it is also eligible for loyalty rewards. This single example touches all four roles and the database.');
}

// ============================================================ SLIDE 23
{
  const s = pptx.addSlide();
  s.background = { color: C.BG };
  header(s, 23, '22 · PROJECT SCREENSHOTS', 'Project screenshots — the working interface', 'All twelve images are captured from the running BiteRush application on localhost:5173.');
  footer(s);

  const gallery = [
    ['01-home', 'Home page'],
    ['06-customer-dashboard', 'Customer dashboard'],
    ['02-restaurants', 'Restaurant listing'],
    ['03-food-menu', 'Food menu'],
    ['10-cart', 'Cart'],
    ['11-checkout', 'Checkout'],
    ['09-order-tracking', 'Order tracking'],
    ['07-rewards', 'Rewards system'],
    ['12-restaurant-dashboard', 'Restaurant dashboard'],
    ['15-delivery-dashboard', 'Delivery partner dashboard'],
    ['17-admin-dashboard', 'Admin panel'],
    ['04-donation', 'Donation page'],
  ];
  gallery.forEach(([name, label], i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 0.62 + col * 3.05, y = 1.52 + row * 1.82;
    rect(s, x, y, 2.9, 1.76, C.WHITE, { line: C.BORDER, r: 0.06 });
    s.addImage({ path: screen(name, true), x: x + 0.135, y: y + 0.05, w: 2.63, h: 1.48 });
    t(s, String(i + 1).padStart(2, '0') + '  ' + label, x + 0.07, y + 1.58, 2.76, 0.15, { size: 7.0, bold: true, color: C.NAVY });
  });

  notes(s, 'This slide is a visual tour of the working project. All twelve screenshots were captured today from the running app on localhost:5173, using real accounts from the project database. The first row shows the public home page, the customer dashboard, the restaurant listing and a real food menu. The second row shows the cart, checkout, the delivered order timeline and the rewards page. The third row shows the restaurant owner dashboard, the delivery partner dashboard, the admin panel and the Food for Everyone donation page. We can open any one of these during the viva if you would like a live demonstration. Notice that the branding, colours and layout are consistent across all four portals, even though each role has different controls and permissions.');
}

// ============================================================ SLIDE 24
{
  const s = pptx.addSlide();
  s.background = { color: C.BG };
  header(s, 24, '23 · CHALLENGES, LEARNING & FUTURE SCOPE', 'Challenges, lessons learned and future scope', 'What we built, what we learned, and what we would add next.');
  footer(s);

  const items = [
    ['Frontend–backend integration', 'Keeping cart, order and coupon response shapes consistent across 16 client service files. Lesson: one Axios instance, one JSON envelope and shared service functions.'],
    ['Authentication and user roles', 'A customer should never open an owner, rider or admin portal. Lesson: guard the UI routes and the APIs, and never allow the admin role at public registration.'],
    ['Order workflow implementation', 'Kitchen and rider updates had to stay valid and visible to the customer. Lesson: one status-transition table and a statusHistory array on every order.'],
    ['Database management', 'Restaurants, dishes, carts, orders and donations have many connections. Lesson: embed items and history; reference shared entities with ObjectId.'],
    ['Rewards integrity', 'Points and vouchers must not be paid twice for one order. Lesson: idempotency reference keys and unique indexes in reward records.'],
  ];
  items.forEach(([title, body], i) => {
    const y = 1.64 + i * 0.98;
    rect(s, 0.62, y, 7.32, 0.88, C.WHITE, { line: C.BORDER, r: 0.08 });
    s.addShape(pptx.ShapeType.ellipse, { x: 0.8, y: y + 0.19, w: 0.38, h: 0.38, fill: { color: i === 4 ? C.NAVY : C.ORANGE }, line: NONE });
    t(s, String(i + 1), 0.8, y + 0.265, 0.38, 0.22, { size: 9.5, bold: true, color: C.WHITE, align: 'center' });
    t(s, title, 1.36, y + 0.11, 3.0, 0.22, { size: 10.3, bold: true, color: C.NAVY });
    t(s, body, 1.36, y + 0.35, 6.35, 0.48, { size: 7.8, color: C.MUTED, lsm: 1.07 });
  });

  rect(s, 8.15, 1.64, 4.57, 4.74, C.NAVY, { line: C.NAVY, r: 0.1 });
  pill(s, 'FUTURE SCOPE  ·  NOT IMPLEMENTED YET', 8.37, 1.82, 2.55, 0.28, '2B476E', C.ORANGE2, { size: 6.8, spacing: 0.8 });
  t(s, 'What we would add next', 8.37, 2.2, 4.0, 0.28, { size: 13.2, bold: true, color: C.WHITE });
  const future = [
    ['credit-card', 'Online payment gateway', 'Real payments (e.g. Razorpay or Stripe); today online payment is simulated.'],
    ['map-pin', 'Live GPS rider tracking', 'Real-time map location; today tracking is status-based only.'],
    ['smartphone', 'Mobile application', 'Customer and rider apps for Android and iOS.'],
    ['chart-column', 'Advanced analytics', 'Sales forecasts, demand trends and customer cohorts.'],
    ['globe', 'Production hardening', 'Cloud image storage, email password reset, rate limiting and deployment.'],
  ];
  future.forEach(([ic, title, body], i) => {
    const y = 2.66 + i * 0.72;
    icon(s, ic, 'orange', 8.4, y + 0.06, 0.27);
    t(s, title, 8.82, y, 3.7, 0.2, { size: 9.3, bold: true, color: C.WHITE });
    t(s, body, 8.82, y + 0.22, 3.65, 0.38, { size: 7.3, color: 'B9C8DA', lsm: 1.06 });
  });

  rect(s, 0.62, 6.56, 12.1, 0.44, C.ORANGE_SOFT, { line: 'FFD0B3', r: 0.08 });
  icon(s, 'circle-alert', 'orange', 0.84, 6.64, 0.24);
  t(s, 'Current build: COD is real; online payment is simulated; tracking is status-based; images are stored locally on the server. Features on the right are proposals, not present in the code.', 1.22, 6.63, 11.25, 0.28, { size: 8.2, bold: true, color: '8A3A08' });

  notes(s, 'This slide reflects on what we learned. The first challenge was integration between React and Express. We solved it by using one Axios instance, consistent response envelopes and service files instead of calling URLs directly from components. The second was roles: we had to protect both the UI routes and the backend APIs, and prevent anyone from registering as an admin. The third was the order state machine, where every step must be valid and recorded in history. The fourth was database modelling: we embed order items and history, and reference shared entities. The fifth was reward integrity, so one order cannot credit points twice. On the right is the future scope. We clearly separate it from what exists today: payment gateway, live GPS, mobile apps, advanced analytics and production deployment are proposals, not implemented features.');
}

// ============================================================ SLIDE 25
{
  const s = pptx.addSlide();
  s.background = { color: C.NAVY };
  rect(s, 0, 0, W, 0.075, C.ORANGE, { shape: pptx.ShapeType.rect });
  footer(s, true);
  s.addShape(pptx.ShapeType.ellipse, { x: -2.4, y: 4.4, w: 5.2, h: 5.2, fill: { color: C.ORANGE, transparency: 90 }, line: { color: C.ORANGE, transparency: 75, width: 1 } });
  s.addShape(pptx.ShapeType.ellipse, { x: -1.2, y: 5.3, w: 3.4, h: 3.4, fill: { color: C.NAVY, transparency: 100 }, line: { color: C.ORANGE, transparency: 65, width: 0.75 } });

  rect(s, 0.7, 0.5, 1.65, 1.05, C.WHITE, { r: 0.12 });
  s.addImage({ path: LOGO, x: 0.77, y: 0.56, w: 1.5, h: 0.93 });
  t(s, 'BiteRush', 2.55, 0.55, 4.0, 0.45, { size: 25, bold: true, color: C.WHITE });
  t(s, 'Online Food Ordering & Management System', 2.56, 1.04, 4.6, 0.24, { size: 9.5, color: 'B9C8DA' });
  pill(s, 'BSc IT  ·  SEMESTER 5  ·  PROJECT VIVA', 2.56, 1.36, 2.36, 0.27, C.NAVY3, C.ORANGE2, { size: 6.8, spacing: 1.0 });

  t(s, 'Thank You', 0.7, 1.92, 6.5, 0.78, { size: 46, bold: true, color: C.ORANGE });
  t(s, 'We welcome your questions and feedback.', 0.74, 2.73, 6.5, 0.3, { size: 14, color: C.WHITE });
  t(s, 'BiteRush connects customers, kitchens, riders and administrators on one order record — and adds food donation and loyalty features that go beyond a standard ordering app.', 0.74, 3.2, 6.55, 0.62, { size: 10.4, color: 'C3D1E2', lsm: 1.16 });

  const stats = [['4', 'user roles'], ['19', 'MongoDB collections'], ['16', 'API route modules'], ['7', 'order statuses']];
  stats.forEach(([n, label], i) => {
    const x = 0.7 + i * 1.7;
    rect(s, x, 4.22, 1.56, 0.92, C.NAVY2, { line: '2D4C75', r: 0.08 });
    t(s, n, x + 0.12, 4.32, 1.3, 0.36, { size: 22, bold: true, color: i === 0 ? C.ORANGE : C.WHITE });
    t(s, label, x + 0.12, 4.7, 1.35, 0.3, { size: 7.1, color: 'B3C4D8', lsm: 1.0 });
  });

  rect(s, 7.62, 0.86, 5.05, 5.9, C.NAVY2, { line: '31517D', r: 0.12 });
  t(s, 'PROJECT TEAM', 7.9, 1.08, 4.4, 0.22, { size: 8.4, bold: true, color: C.ORANGE2, spacing: 1.5 });
  const team = [
    ['Patel Smitkumar Chetanbhai', 'Project Leader & Frontend Developer', '2402106040'],
    ['Panchal Dhruv Alkeshbhai', 'Team Member', '2402106031'],
    ['Bhatt Priyanshu Kapilbhai', 'Team Member', '2402106003'],
    ['Soni Henil Vipulbhai', 'Team Member', '2402106052'],
  ];
  team.forEach((m, i) => {
    const y = 1.48 + i * 1.04;
    rect(s, 7.9, y, 4.48, 0.9, '19375B', { line: '2E4D76', r: 0.08 });
    s.addShape(pptx.ShapeType.ellipse, { x: 8.05, y: y + 0.22, w: 0.44, h: 0.44, fill: { color: i === 0 ? C.ORANGE : '2B4B75' }, line: NONE });
    t(s, m[0].split(' ').map((x) => x[0]).slice(0, 2).join(''), 8.05, y + 0.34, 0.44, 0.2, { size: 9, bold: true, color: C.WHITE, align: 'center' });
    t(s, m[0], 8.64, y + 0.13, 3.6, 0.22, { size: 10.3, bold: true, color: C.WHITE });
    t(s, m[1], 8.64, y + 0.38, 3.55, 0.2, { size: 7.8, color: C.ORANGE2 });
    t(s, 'Enrollment No.  ' + m[2], 8.64, y + 0.62, 3.55, 0.18, { size: 7.9, color: 'AFC2D8' });
  });
  rect(s, 7.9, 5.72, 4.48, 0.012, '36557F', { shape: pptx.ShapeType.rect });
  t(s, 'Faculty questions & discussion', 7.9, 5.88, 4.45, 0.26, { size: 12.5, bold: true, color: C.WHITE });
  t(s, 'BiteRush  ·  Ahmedabad  ·  BSc IT Semester 5', 7.9, 6.2, 4.45, 0.2, { size: 8.2, color: '9FB3CC' });

  notes(s, 'To conclude, BiteRush is a complete full-stack academic project that connects four roles through one order lifecycle. A customer can discover food, place an order and track it; a restaurant can manage its menu and orders; a delivery partner can complete deliveries; and an administrator can control approvals, users and platform settings. We also built two features that go beyond a basic food-ordering app: Food for Everyone for surplus food donations, and BiteRush Rewards for streaks, vouchers and referrals. The project gave us practical experience in React, REST APIs, MongoDB data modelling, authentication, role-based access and debugging real workflows. Thank you for your attention. Our team is ready to answer your questions and give a live demonstration if required.');
}

// Save
const maxSlides = Number(process.env.MAX_SLIDES || 0);
if (maxSlides > 0) pptx._slides = pptx._slides.slice(0, maxSlides);
const out = process.env.OUT_FILE ? path.join(__dirname, process.env.OUT_FILE) : path.join(__dirname, 'BiteRush-Project-Presentation.pptx');
pptx.writeFile({ fileName: out }).then(() => {
  console.log('written', out, 'slides:', pptx.slides.length);
}).catch((e) => { console.error(e); process.exit(1); });
