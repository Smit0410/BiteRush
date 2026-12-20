const { chromium } = require('playwright-core');
const path = require('path');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = 'http://localhost:5173';
const API = 'http://localhost:5000/api';
const OUT = path.join(__dirname, 'assets', 'screenshots');

const ACCOUNTS = {
  customer: { email: 'customer1@biterush.com', password: 'Password@123' },
  owner: { email: 'owner.gujaratithali@biterush.com', password: 'Demo@123' },
  delivery: { email: 'delivery1@biterush.com', password: 'Password@123' },
  admin: { email: 'admin@biterush.com', password: 'Admin@123' },
};

const REST_ID = '6b0e5bc00d915a072ba68621';
const ORDER_ID = '6b102314a8903743adac212c';

async function login(creds) {
  const r = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(creds),
  });
  const j = await r.json();
  if (!r.ok) throw new Error('Login failed: ' + JSON.stringify(j));
  return j.data?.token || j.token;
}

async function makeContext(browser, token) {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1.5,
    locale: 'en-IN',
  });
  if (token) {
    await ctx.addInitScript((t) => {
      localStorage.setItem('biterush_token', t);
    }, token);
  }
  return ctx;
}

async function shot(page, name, opts = {}) {
  const target = path.join(OUT, name + '.png');
  await page.screenshot({ path: target, fullPage: false, ...opts });
  console.log('saved', name);
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const tokens = {};
  for (const [k, v] of Object.entries(ACCOUNTS)) tokens[k] = await login(v);

  // Public pages
  const pub = await makeContext(browser, null);
  const p = await pub.newPage();

  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(1500);
  await shot(p, '01-home');

  await p.goto(BASE + '/restaurants', { waitUntil: 'networkidle' });
  await p.waitForTimeout(1500);
  await shot(p, '02-restaurants');

  await p.goto(BASE + '/restaurant/' + REST_ID, { waitUntil: 'networkidle' });
  await p.waitForTimeout(1800);
  await shot(p, '03-food-menu');

  await p.goto(BASE + '/food-for-everyone', { waitUntil: 'networkidle' });
  await p.waitForTimeout(2000);
  await shot(p, '04-donation');

  await p.goto(BASE + '/login', { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  await shot(p, '05-login');
  await pub.close();

  // Customer pages
  const cust = await makeContext(browser, tokens.customer);
  const c = await cust.newPage();
  await c.goto(BASE + '/dashboard', { waitUntil: 'networkidle' });
  await c.waitForTimeout(1800);
  await shot(c, '06-customer-dashboard');

  await c.goto(BASE + '/rewards', { waitUntil: 'networkidle' });
  await c.waitForTimeout(2000);
  await shot(c, '07-rewards');
  await c.screenshot({ path: path.join(OUT, '07b-rewards-full.png'), fullPage: true });

  await c.goto(BASE + '/my-orders', { waitUntil: 'networkidle' });
  await c.waitForTimeout(1800);
  await shot(c, '08-my-orders');

  await c.goto(BASE + '/track-order/' + ORDER_ID, { waitUntil: 'networkidle' });
  await c.waitForTimeout(2000);
  await shot(c, '09-order-tracking');

  // Cart with real menu items shown through session-only API response (DB untouched)
  const cartPayload = {
    success: true,
    statusCode: 200,
    message: 'Success',
    data: {
      _id: '6b0e5ce0bd281b0e208d20ab',
      user: '6b0d9658675b46ad7ffe1177',
      restaurant: {
        _id: REST_ID,
        name: 'Gujarati Thali House',
        logo: '',
        deliveryFee: 25,
        minOrder: 0,
        address: { area: 'CG Road', city: 'Ahmedabad' },
      },
      items: [
        {
          _id: 'item1',
          dish: { _id: '6b0e5bc0c65534246372a8d4', name: 'Special Gujarati Thali', price: 279, isAvailable: true },
          name: 'Special Gujarati Thali',
          price: 279,
          image: '/uploads/demo/gujarati-1.jpg',
          qty: 2,
        },
        {
          _id: 'item2',
          dish: { _id: '6b0e5bc0c65534246372a8d5', name: 'Kathiyawadi Thali', price: 299, isAvailable: true },
          name: 'Kathiyawadi Thali',
          price: 299,
          image: '/uploads/image-1796720332393-905464632.jpg',
          qty: 1,
        },
        {
          _id: 'item3',
          dish: { _id: '6b0e5bc0c65534246372a8dc', name: 'Kesar Shrikhand', price: 99, isAvailable: true },
          name: 'Kesar Shrikhand',
          price: 99,
          image: '/uploads/demo/dessert-1.jpg',
          qty: 1,
        },
      ],
      subtotal: 956,
      discount: 0,
      deliveryFee: 25,
      total: 981,
      coupon: { code: null, discountType: null, discountValue: 0, maxDiscount: null },
    },
  };
  await c.route('**/api/cart', (route) => {
    if (route.request().method() === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(cartPayload) });
    }
    return route.continue();
  });
  await c.goto(BASE + '/cart', { waitUntil: 'networkidle' });
  await c.waitForTimeout(1500);
  await shot(c, '10-cart');
  await c.screenshot({ path: path.join(OUT, '10b-cart-full.png'), fullPage: true });

  await c.goto(BASE + '/checkout', { waitUntil: 'networkidle' });
  await c.waitForTimeout(1800);
  await shot(c, '11-checkout');
  await c.screenshot({ path: path.join(OUT, '11b-checkout-full.png'), fullPage: true });
  await cust.close();

  // Restaurant owner
  const owner = await makeContext(browser, tokens.owner);
  const o = await owner.newPage();
  await o.goto(BASE + '/restaurant/dashboard', { waitUntil: 'networkidle' });
  await o.waitForTimeout(2000);
  await shot(o, '12-restaurant-dashboard');
  await o.goto(BASE + '/restaurant/orders', { waitUntil: 'networkidle' });
  await o.waitForTimeout(1800);
  await shot(o, '13-restaurant-orders');
  await o.goto(BASE + '/restaurant/menu', { waitUntil: 'networkidle' });
  await o.waitForTimeout(1500);
  await shot(o, '14-restaurant-menu');
  await owner.close();

  // Delivery partner
  const del = await makeContext(browser, tokens.delivery);
  const d = await del.newPage();
  await d.goto(BASE + '/delivery/dashboard', { waitUntil: 'networkidle' });
  await d.waitForTimeout(2000);
  await shot(d, '15-delivery-dashboard');
  await d.goto(BASE + '/delivery/assigned', { waitUntil: 'networkidle' });
  await d.waitForTimeout(1800);
  await shot(d, '16-delivery-assigned');
  await del.close();

  // Admin
  const adm = await makeContext(browser, tokens.admin);
  const a = await adm.newPage();
  await a.goto(BASE + '/admin/dashboard', { waitUntil: 'networkidle' });
  await a.waitForTimeout(2200);
  await shot(a, '17-admin-dashboard');
  await a.goto(BASE + '/admin/restaurant-approvals', { waitUntil: 'networkidle' });
  await a.waitForTimeout(1600);
  await shot(a, '18-admin-approvals');
  await a.goto(BASE + '/admin/orders', { waitUntil: 'networkidle' });
  await a.waitForTimeout(1600);
  await shot(a, '19-admin-orders');
  await a.goto(BASE + '/admin/loyalty', { waitUntil: 'networkidle' });
  await a.waitForTimeout(1600);
  await shot(a, '20-admin-loyalty');
  await adm.close();

  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
