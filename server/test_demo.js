/**
 * BiteRush end-to-end demo verification.
 *
 * Exercises the real HTTP API (server must be running) and covers:
 *   Workflow A - owner registers a restaurant, admin approves, it goes public
 *   Workflow B - owner adds a dish, it appears in the menu for customers
 *   Workflow C - customer browses, opens a menu and adds dishes to the cart
 *   Workflow D - admin lists restaurants and manages their status
 * plus negative cases: duplicate registration, invalid forms, bad uploads and
 * cross-restaurant (unauthorized) dish operations.
 *
 * Usage: npm run test:demo   (or: node test_demo.js)
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');

const BASE_URL = process.env.API_URL || 'http://localhost:5000/api';

const results = [];
const record = (name, passed, details = '') => {
  results.push({ name, passed, details });
  console.log(`${passed ? '✅ PASS' : '❌ FAIL'}: ${name}${details ? ` (${details})` : ''}`);
};

const api = async (pathName, { method = 'GET', token, body, form, raw } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (form) {
    payload = form;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const res = await fetch(`${BASE_URL}${pathName}`, { method, headers, body: payload });
  if (raw) return res;

  let json = null;
  try {
    json = await res.json();
  } catch (error) {
    json = null;
  }
  return { status: res.status, json, data: json?.data, message: json?.message };
};

const login = async (email, password) => {
  const res = await api('/auth/login', { method: 'POST', body: { email, password } });
  return res.data?.token;
};

const findDishImage = () => {
  const dir = path.join(__dirname, 'uploads', 'demo');
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.jpg')) : [];
  return files.length ? path.join(dir, files[0]) : null;
};

const imageForm = (fields, imagePath, fieldName = 'image') => {
  const form = new FormData();
  Object.entries(fields).forEach(([key, value]) => form.append(key, value));
  if (imagePath) {
    const buffer = fs.readFileSync(imagePath);
    form.append(fieldName, new Blob([buffer], { type: 'image/jpeg' }), path.basename(imagePath));
  }
  return form;
};

async function main() {
  console.log(`🧪 BiteRush demo verification against ${BASE_URL}\n`);

  const stamp = Date.now();
  const ownerEmail = `qa.owner.${stamp}@biterush.com`;
  const restaurantName = `QA Test Kitchen ${stamp}`;
  let ownerToken = null;
  let customerToken = null;
  let adminToken = null;
  let restaurantId = null;
  let dishId = null;
  let createdUserId = null;

  // ---------- 0. Health ----------
  const health = await api('/health');
  record('API health check', health.status === 200 && health.json?.status === 'OK');

  // ---------- 1. Logins ----------
  adminToken = await login('admin@biterush.com', 'Admin@123');
  record('Super Admin login', Boolean(adminToken));

  customerToken = await login('customer1@biterush.com', 'Password@123');
  record('Customer login', Boolean(customerToken));

  const demoOwnerToken = await login('owner.ahmedabadpizza@biterush.com', 'Demo@123');
  record('Demo owner login (owner.ahmedabadpizza@biterush.com / Demo@123)', Boolean(demoOwnerToken));

  // ---------- 2. New owner registration ----------
  const register = await api('/auth/register', {
    method: 'POST',
    body: { name: 'QA Owner', email: ownerEmail, password: 'Demo@123', phone: '9812345670', role: 'restaurant_owner' },
  });
  ownerToken = register.data?.token;
  createdUserId = register.data?._id;
  record(
    'Restaurant owner registration',
    register.status === 201 && register.data?.role === 'restaurant_owner',
    ownerEmail
  );

  // Owner without a restaurant: no error, just null data (previously a 404 toast)
  const emptyMine = await api('/restaurants/mine', { token: ownerToken });
  record(
    'New owner has no restaurant yet (200 + null, not 404)',
    emptyMine.status === 200 && emptyMine.data === null
  );

  // ---------- 3. Invalid restaurant submissions ----------
  const missingName = await api('/restaurants', {
    method: 'POST',
    token: ownerToken,
    body: {
      description: 'no name',
      cuisineType: ['Pizza'],
      address: { line1: '1 Test Road', area: 'Satellite', city: 'Ahmedabad', pincode: '380015' },
    },
  });
  record('Invalid restaurant (missing name) rejected', missingName.status === 400, missingName.message);

  const badPhone = await api('/restaurants', {
    method: 'POST',
    token: ownerToken,
    body: {
      name: 'Bad Phone Kitchen',
      cuisineType: ['Pizza'],
      phone: '12345',
      address: { line1: '1 Test Road', area: 'Satellite', city: 'Ahmedabad', pincode: '380015' },
    },
  });
  record('Invalid restaurant (bad phone) rejected', badPhone.status === 400, badPhone.message);

  const missingAddress = await api('/restaurants', {
    method: 'POST',
    token: ownerToken,
    body: { name: 'No Address Kitchen', cuisineType: ['Pizza'] },
  });
  record('Invalid restaurant (missing address) rejected', missingAddress.status === 400, missingAddress.message);

  // ---------- WORKFLOW A: create -> pending -> approve -> public ----------
  const created = await api('/restaurants', {
    method: 'POST',
    token: ownerToken,
    body: {
      name: restaurantName,
      description: 'QA kitchen created by the automated demo test',
      cuisineType: ['Pizza', 'Fast Food'],
      phone: '9812345670',
      email: 'qa.kitchen@biterush.com',
      address: { line1: '99 Test Avenue', area: 'Satellite', city: 'Ahmedabad', pincode: '380015' },
      openingHours: { open: '10:00', close: '23:00' },
      deliveryTime: '25-35 mins',
      minOrder: 149,
      deliveryFee: 25,
      isActive: true,
    },
  });
  restaurantId = created.data?._id;
  record(
    'Owner creates restaurant (Pending Approval)',
    created.status === 201 && created.data?.isApproved === false,
    restaurantName
  );

  const duplicate = await api('/restaurants', {
    method: 'POST',
    token: ownerToken,
    body: {
      name: `${restaurantName} duplicate`,
      cuisineType: ['Pizza'],
      address: { line1: '1 Other Road', area: 'Bopal', city: 'Ahmedabad', pincode: '380058' },
    },
  });
  record('Duplicate restaurant blocked', duplicate.status === 409, duplicate.message);

  const publicSearchPending = await api(`/restaurants?search=${encodeURIComponent(restaurantName)}`);
  record(
    'Pending restaurant hidden from public listing',
    Array.isArray(publicSearchPending.data?.restaurants) && publicSearchPending.data.restaurants.length === 0
  );

  const pendingList = await api('/admin/restaurants?isApproved=false&limit=100', { token: adminToken });
  const appearsInAdmin = (pendingList.data?.restaurants || []).some((r) => r._id === restaurantId);
  record('New registration visible in admin pending list', pendingList.status === 200 && appearsInAdmin);

  const approved = await api(`/restaurants/${restaurantId}/approve`, { method: 'PUT', token: adminToken });
  record('Admin approves restaurant', approved.status === 200 && approved.data?.isApproved === true);

  const publicSearchApproved = await api(`/restaurants?search=${encodeURIComponent(restaurantName)}`);
  const publicHit = (publicSearchApproved.data?.restaurants || []).find((r) => r._id === restaurantId);
  record('Approved restaurant appears on customer homepage API', Boolean(publicHit));

  const ownerMine = await api('/restaurants/mine', { token: ownerToken });
  record(
    'Owner sees own restaurant with approval status',
    ownerMine.data?._id === restaurantId && ownerMine.data?.isApproved === true
  );

  // Rejected restaurant should disappear from public listing again
  const rejected = await api(`/restaurants/${restaurantId}/reject`, {
    method: 'PUT',
    token: adminToken,
    body: { reason: 'QA reject test' },
  });
  const afterReject = await api(`/restaurants?search=${encodeURIComponent(restaurantName)}`);
  record(
    'Admin rejects restaurant and it leaves public listing',
    rejected.status === 200 && (afterReject.data?.restaurants || []).length === 0
  );
  await api(`/restaurants/${restaurantId}/approve`, { method: 'PUT', token: adminToken });

  // ---------- WORKFLOW B: dish creation ----------
  const categories = await api('/categories');
  const categoryList = Array.isArray(categories.data) ? categories.data : [];
  const pizzaCategory = categoryList.find((c) => c.name === 'Pizza') || categoryList[0];
  record('Food categories available for dish form', Boolean(pizzaCategory));

  const dishImage = findDishImage();
  const dishForm = new FormData();
  dishForm.append('name', 'QA Margherita Pizza');
  dishForm.append('description', 'Created by the automated verification run');
  dishForm.append('category', pizzaCategory?._id || '');
  dishForm.append('price', '299');
  dishForm.append('discountedPrice', '249');
  dishForm.append('isVeg', 'true');
  dishForm.append('isAvailable', 'true');
  dishForm.append('isPopular', 'true');
  dishForm.append('spiceLevel', 'Medium'); // the exact label the React form sends
  dishForm.append('preparationTime', '18');
  if (dishImage) {
    dishForm.append('image', new Blob([fs.readFileSync(dishImage)], { type: 'image/jpeg' }), path.basename(dishImage));
  }

  const dishCreated = await api('/dishes', { method: 'POST', token: ownerToken, form: dishForm });
  dishId = dishCreated.data?._id;
  record(
    'Owner adds dish with image (spiceLevel "Medium" accepted)',
    dishCreated.status === 201 && dishCreated.data?.spiceLevel === 'medium',
    dishCreated.message
  );
  record(
    'Dish stored with image and restaurant reference',
    Boolean(dishCreated.data?.image?.startsWith('/uploads/')) && dishCreated.data?.restaurant === restaurantId ||
      dishCreated.data?.restaurant?._id === restaurantId,
    dishCreated.data?.image
  );
  record('Dish popular flag persisted', dishCreated.data?.isPopular === true);

  const nonVegForm = new FormData();
  nonVegForm.append('name', 'QA Chicken Tikka');
  nonVegForm.append('category', pizzaCategory?._id || '');
  nonVegForm.append('price', '349');
  nonVegForm.append('isVeg', 'false');
  nonVegForm.append('spiceLevel', 'Extra Spicy');
  const nonVeg = await api('/dishes', { method: 'POST', token: ownerToken, form: nonVegForm });
  record(
    'Non-Veg flag and "Extra Spicy" label normalised correctly',
    nonVeg.status === 201 && nonVeg.data?.isVeg === false && nonVeg.data?.spiceLevel === 'spicy'
  );

  const invalidDish = await api('/dishes', {
    method: 'POST',
    token: ownerToken,
    form: imageForm({ price: '199' }, null),
  });
  record('Dish without name rejected', invalidDish.status === 400, invalidDish.message);

  const zeroPrice = await api('/dishes', {
    method: 'POST',
    token: ownerToken,
    form: imageForm({ name: 'Zero Price Dish', price: '0' }, null),
  });
  record('Dish with price 0 rejected', zeroPrice.status === 400, zeroPrice.message);

  const badDiscount = await api('/dishes', {
    method: 'POST',
    token: ownerToken,
    form: imageForm({ name: 'Bad Discount Dish', price: '200', discountedPrice: '250' }, null),
  });
  record('Discounted price above base price rejected', badDiscount.status === 400, badDiscount.message);

  const badImageForm = new FormData();
  badImageForm.append('name', 'Bad Image Dish');
  badImageForm.append('price', '150');
  badImageForm.append('image', new Blob([Buffer.from('this is not an image')], { type: 'text/plain' }), 'note.txt');
  const badImage = await api('/dishes', { method: 'POST', token: ownerToken, form: badImageForm });
  record('Non-image upload rejected', badImage.status === 400, badImage.message);

  // Menu visibility
  const menuForCustomer = await api(`/dishes/restaurant/${restaurantId}`, { token: customerToken });
  record(
    'Customer sees approved restaurant menu with new dish',
    Array.isArray(menuForCustomer.data) && menuForCustomer.data.some((d) => d._id === dishId)
  );

  const availabilityOff = await api(`/dishes/${dishId}/availability`, {
    method: 'PATCH',
    token: ownerToken,
    body: { isAvailable: false },
  });
  const menuAfterHide = await api(`/dishes/restaurant/${restaurantId}`, { token: customerToken });
  record(
    'Owner disables dish availability and it hides from customers',
    availabilityOff.status === 200 &&
      availabilityOff.data?.isAvailable === false &&
      !menuAfterHide.data.some((d) => d._id === dishId)
  );

  const ownerMenu = await api(`/dishes/restaurant/${restaurantId}`, { token: ownerToken });
  record(
    'Owner dashboard still lists the unavailable dish',
    ownerMenu.data.some((d) => d._id === dishId)
  );

  await api(`/dishes/${dishId}/availability`, { method: 'PATCH', token: ownerToken, body: { isAvailable: true } });

  const editForm = new FormData();
  editForm.append('name', 'QA Margherita Pizza (Edited)');
  editForm.append('price', '309');
  editForm.append('isVeg', 'true');
  editForm.append('spiceLevel', 'mild');
  const edited = await api(`/dishes/${dishId}`, { method: 'PUT', token: ownerToken, form: editForm });
  record(
    'Owner edits own dish without losing price/veg data',
    edited.status === 200 && edited.data?.name === 'QA Margherita Pizza (Edited)' && edited.data?.price === 309
  );

  // ---------- Cross-restaurant authorization ----------
  const otherOwnerDishes = await api('/restaurants/mine', { token: demoOwnerToken });
  const otherRestaurantId = otherOwnerDishes.data?._id;

  const foreignUpdate = await api(`/dishes/${dishId}`, {
    method: 'PUT',
    token: demoOwnerToken,
    form: imageForm({ name: 'Hijacked Dish' }, null),
  });
  record('Another owner cannot edit this dish (403)', foreignUpdate.status === 403, foreignUpdate.message);

  const foreignDelete = await api(`/dishes/${dishId}`, { method: 'DELETE', token: demoOwnerToken });
  record('Another owner cannot delete this dish (403)', foreignDelete.status === 403, foreignDelete.message);

  const foreignAvailability = await api(`/dishes/${dishId}/availability`, {
    method: 'PATCH',
    token: demoOwnerToken,
    body: { isAvailable: false },
  });
  record('Another owner cannot toggle this dish (403)', foreignAvailability.status === 403);

  const foreignRestaurantUpdate = await api(`/restaurants/${restaurantId}`, {
    method: 'PUT',
    token: demoOwnerToken,
    body: { name: 'Hijacked Restaurant' },
  });
  record('Another owner cannot edit this restaurant (403)', foreignRestaurantUpdate.status === 403);

  const dishCreatedByOther = await api('/dishes', {
    method: 'POST',
    token: demoOwnerToken,
    form: imageForm({ name: 'Demo Owner New Dish', price: '179', category: pizzaCategory?._id || '' }, null),
  });
  record(
    'Owner dish is always linked to their own restaurant',
    dishCreatedByOther.data?.restaurant === otherRestaurantId ||
      dishCreatedByOther.data?.restaurant?._id === otherRestaurantId,
    `restaurant ${otherRestaurantId}`
  );
  if (dishCreatedByOther.data?._id) {
    await api(`/dishes/${dishCreatedByOther.data._id}`, { method: 'DELETE', token: demoOwnerToken });
  }

  // ---------- Demo catalogue sanity ----------
  const allPublic = await api('/restaurants?limit=100');
  const restaurants = allPublic.data?.restaurants || [];
  record('Customer homepage receives many restaurants', restaurants.length >= 10, `${restaurants.length} restaurants`);
  record(
    'All public restaurants are approved + active',
    restaurants.every((r) => r.isApproved && r.isActive)
  );
  record(
    'Demo restaurants have logos and cover images',
    restaurants.filter((r) => r.logo && r.coverImage).length >= 10,
    `${restaurants.filter((r) => r.logo && r.coverImage).length} with images`
  );

  const DEMO_RESTAURANT_NAMES = [
    'Ahmedabad Pizza House',
    'Urban Burger Kitchen',
    'Royal Punjabi Dhaba',
    'The South Indian Kitchen',
    'Gujarati Thali House',
    'Spice Route Restaurant',
    'Chinese Wok Express',
    'The Biryani Junction',
    'Healthy Bowl Cafe',
    'Sweet Cravings',
    'Sandwich Street',
    'Tandoori Nights',
    'Dosa Factory',
    'Momo Mania',
    'Chai & Snacks Corner',
  ];

  const demoRestaurants = restaurants.filter((r) => DEMO_RESTAURANT_NAMES.includes(r.name));
  record(
    'All 15 demo restaurants are present in the catalogue',
    demoRestaurants.length === 15,
    `${demoRestaurants.length} found`
  );

  const dishCounts = [];
  let totalImages = 0;
  const imageSet = new Set();
  for (const restaurant of demoRestaurants) {
    const menu = await api(`/dishes/restaurant/${restaurant._id}`);
    dishCounts.push({ name: restaurant.name, count: (menu.data || []).length });
    (menu.data || []).forEach((dish) => {
      if (dish.image) {
        totalImages += 1;
        imageSet.add(dish.image);
      }
    });
  }
  const minDishes = dishCounts.length ? Math.min(...dishCounts.map((d) => d.count)) : 0;
  record('Every demo restaurant has at least 8 dishes', minDishes >= 8, `min ${minDishes}`);
  record(
    'Dishes use many different images (not one repeated photo)',
    imageSet.size >= 20,
    `${imageSet.size} unique images across ${totalImages} dishes`
  );

  const demoOwnerIds = new Set(demoRestaurants.map((r) => r.owner?._id || r.owner));
  record(
    'Each demo restaurant has its own owner account',
    demoOwnerIds.size === demoRestaurants.length,
    `${demoOwnerIds.size} owners for ${demoRestaurants.length} restaurants`
  );

  const dishSearch = await api('/dishes?search=Biryani&limit=50');
  record(
    'Food dish search works',
    (dishSearch.data?.dishes || []).length > 0,
    `${dishSearch.data?.dishes?.length || 0} matches`
  );

  const restaurantSearch = await api(`/restaurants?search=${encodeURIComponent('Pizza')}`);
  record(
    'Restaurant search works',
    (restaurantSearch.data?.restaurants || []).length > 0,
    `${restaurantSearch.data?.restaurants?.length || 0} matches`
  );

  const cuisineFilter = await api(`/restaurants?cuisine=${encodeURIComponent('Biryani')}`);
  record(
    'Cuisine filter works',
    (cuisineFilter.data?.restaurants || []).length > 0,
    `${cuisineFilter.data?.restaurants?.length || 0} matches`
  );

  // ---------- WORKFLOW C: customer cart + checkout ----------
  await api('/cart/clear', { method: 'DELETE', token: customerToken });
  const browseMenu = await api(`/dishes/restaurant/${restaurants[0]._id}`, { token: customerToken });
  const menuDish = (browseMenu.data || []).find((d) => d.isAvailable);
  record('Customer opens a restaurant menu', Boolean(menuDish), restaurants[0]?.name);

  const addToCart = await api('/cart/add', { method: 'POST', token: customerToken, body: { dishId: menuDish._id, qty: 2 } });
  const cart = addToCart.data;
  record(
    'Customer adds dish to cart',
    addToCart.status === 200 && cart?.items?.length === 1 && cart?.items[0]?.qty === 2,
    `subtotal ₹${cart?.subtotal}`
  );

  const updatedQty = await api('/cart/update', {
    method: 'PUT',
    token: customerToken,
    body: { dishId: menuDish._id, qty: 3 },
  });
  record(
    'Customer increases quantity in cart',
    updatedQty.data?.items?.[0]?.qty === 3,
    `subtotal ₹${updatedQty.data?.subtotal}`
  );

  const secondRestaurantMenu = await api(`/dishes/restaurant/${restaurants[1]._id}`, { token: customerToken });
  const otherDish = (secondRestaurantMenu.data || []).find((d) => d.isAvailable);
  const conflict = await api('/cart/add', { method: 'POST', token: customerToken, body: { dishId: otherDish._id, qty: 1 } });
  record(
    'Mixed-restaurant cart is blocked with 409',
    conflict.status === 409,
    conflict.message
  );

  const addresses = await api('/users/addresses', { token: customerToken });
  const address = Array.isArray(addresses.data) ? addresses.data[0] : null;
  record('Customer has a saved delivery address', Boolean(address));

  const order = await api('/orders', {
    method: 'POST',
    token: customerToken,
    body: {
      deliveryAddress: {
        line1: address?.line1 || 'QA Street',
        area: address?.area || 'Navrangpura',
        city: 'Ahmedabad',
        pincode: address?.pincode || '380009',
      },
      paymentMethod: 'cod',
    },
  });
  record(
    'Customer proceeds to checkout and places order',
    order.status === 201 && Boolean(order.data?._id),
    `order ${order.data?.orderNumber || order.data?._id} total ₹${order.data?.total}`
  );

  const cartAfterOrder = await api('/cart', { token: customerToken });
  record('Cart is cleared after checkout', (cartAfterOrder.data?.items || []).length === 0);

  const myOrders = await api('/orders/my-orders', { token: customerToken });
  const orderList = myOrders.data?.orders || [];
  record('Order appears in customer order history', orderList.length > 0, `${orderList.length} orders`);

  // ---------- WORKFLOW D: admin panel ----------
  const adminRestaurants = await api('/admin/restaurants?limit=100', { token: adminToken });
  record(
    'Admin sees all restaurants (approved + pending)',
    adminRestaurants.status === 200 && (adminRestaurants.data?.restaurants || []).length >= 15,
    `${adminRestaurants.data?.total} restaurants`
  );

  const adminPending = await api('/admin/restaurants/pending', { token: adminToken });
  record('Admin pending applications endpoint works', adminPending.status === 200, `${adminPending.data?.total} pending`);

  const adminDishes = await api('/admin/dishes?limit=100', { token: adminToken });
  record(
    'Admin sees all dishes',
    adminDishes.status === 200 && (adminDishes.data?.total || 0) > 100,
    `${adminDishes.data?.total} dishes`
  );

  const adminOwners = await api('/admin/owners', { token: adminToken });
  record('Admin sees restaurant owners', (adminOwners.data?.total || 0) >= 15, `${adminOwners.data?.total} owners`);

  const adminCustomers = await api('/admin/customers', { token: adminToken });
  record('Admin sees customers', (adminCustomers.data?.total || 0) > 0, `${adminCustomers.data?.total} customers`);

  const adminDelivery = await api('/admin/delivery-partners', { token: adminToken });
  record(
    'Admin sees delivery partners',
    (adminDelivery.data?.total || 0) > 0,
    `${adminDelivery.data?.total} partners`
  );

  const toggleStatus = await api(`/restaurants/${restaurantId}/toggle-active`, { method: 'PUT', token: adminToken });
  const hiddenWhileClosed = await api(`/restaurants?search=${encodeURIComponent(restaurantName)}`);
  record(
    'Admin manages restaurant status (deactivate hides it publicly)',
    toggleStatus.data?.isActive === false && (hiddenWhileClosed.data?.restaurants || []).length === 0
  );
  await api(`/restaurants/${restaurantId}/toggle-active`, { method: 'PUT', token: adminToken });

  const customerBlocked = await api('/admin/restaurants', { token: customerToken });
  record('Customer blocked from admin endpoints (403)', customerBlocked.status === 403);

  const guestBlocked = await api('/admin/restaurants');
  record('Guest blocked from admin endpoints (401)', guestBlocked.status === 401);

  // ---------- 4. Restaurant image upload ----------
  if (dishImage) {
    const logoForm = new FormData();
    logoForm.append('logo', new Blob([fs.readFileSync(dishImage)], { type: 'image/jpeg' }), 'logo.jpg');
    const logoUpload = await api('/restaurants/images', { method: 'POST', token: ownerToken, form: logoForm });
    record(
      'Owner uploads restaurant logo',
      logoUpload.status === 200 && Boolean(logoUpload.data?.logo?.startsWith('/uploads/')),
      logoUpload.data?.logo
    );
  }

  const emptyUpload = await api('/restaurants/images', { method: 'POST', token: ownerToken, form: new FormData() });
  record('Empty image upload rejected', emptyUpload.status === 400, emptyUpload.message);

  // ---------- Cleanup (keeps the demo database tidy) ----------
  if (restaurantId) await api(`/restaurants/${restaurantId}`, { method: 'DELETE', token: adminToken });
  if (createdUserId) await api(`/users/${createdUserId}`, { method: 'DELETE', token: adminToken });

  console.log('\n=========================================');
  const passed = results.filter((r) => r.passed).length;
  console.log(`Summary: ${passed}/${results.length} checks passed`);
  const failures = results.filter((r) => !r.passed);
  if (failures.length) {
    console.log('\nFailures:');
    failures.forEach((f) => console.log(` - ${f.name}${f.details ? `: ${f.details}` : ''}`));
  }
  console.log('=========================================\n');

  process.exit(failures.length === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error('❌ Test run crashed:', error);
  process.exit(1);
});
