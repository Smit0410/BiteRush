require('dotenv').config();

const baseURL = process.env.API_URL || 'http://localhost:5000/api';

async function runTests() {
  console.log(`🧪 Running Phase 1 Integration Tests against: ${baseURL}\n`);

  const results = [];

  const record = (name, passed, details = '') => {
    results.push({ name, passed, details });
    const mark = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${mark}: ${name} ${details ? '(' + details + ')' : ''}`);
  };

  try {
    // 1. Health check
    const healthRes = await fetch(`${baseURL}/health`);
    const healthJson = await healthRes.json();
    record('API Health Check', healthRes.status === 200 && healthJson.status === 'OK');

    // 2. Super Admin Login
    const adminLoginRes = await fetch(`${baseURL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@biterush.com', password: 'Admin@123' }),
    });
    const adminJson = await adminLoginRes.json();
    const adminToken = adminJson?.data?.token;
    record('Super Admin Login', adminLoginRes.status === 200 && adminJson?.data?.role === 'admin', `Role: ${adminJson?.data?.role}`);

    // 3. Restaurant Owner Login
    const ownerLoginRes = await fetch(`${baseURL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'owner1@biterush.com', password: 'Password@123' }),
    });
    const ownerJson = await ownerLoginRes.json();
    const ownerToken = ownerJson?.data?.token;
    record('Restaurant Owner Login', ownerLoginRes.status === 200 && ownerJson?.data?.role === 'restaurant_owner', `Role: ${ownerJson?.data?.role}`);

    // 4. Delivery Partner Login
    const deliveryLoginRes = await fetch(`${baseURL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'delivery1@biterush.com', password: 'Password@123' }),
    });
    const deliveryJson = await deliveryLoginRes.json();
    const deliveryToken = deliveryJson?.data?.token;
    record('Delivery Partner Login', deliveryLoginRes.status === 200 && deliveryJson?.data?.role === 'delivery_partner', `Role: ${deliveryJson?.data?.role}`);

    // 5. Customer Login
    const customerLoginRes = await fetch(`${baseURL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'customer1@biterush.com', password: 'Password@123' }),
    });
    const customerJson = await customerLoginRes.json();
    const customerToken = customerJson?.data?.token;
    record('Customer Login', customerLoginRes.status === 200 && customerJson?.data?.role === 'customer', `Role: ${customerJson?.data?.role}`);

    // 6. Test Customer Registration
    const testEmail = `test_${Date.now()}@test.com`;
    const regRes = await fetch(`${baseURL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Phase 1 Tester',
        email: testEmail,
        password: 'Password@123',
        phone: '9876543210',
        role: 'customer',
      }),
    });
    const regJson = await regRes.json();
    const newCustomerToken = regJson?.data?.token;
    record('Customer Registration', regRes.status === 201 && regJson?.data?.role === 'customer', `Email: ${testEmail}`);

    // 7. Security: Verify that registering with role='admin' is prevented
    const adminExploitEmail = `exploit_${Date.now()}@test.com`;
    const exploitRes = await fetch(`${baseURL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Hacker Admin',
        email: adminExploitEmail,
        password: 'Password@123',
        phone: '9876543211',
        role: 'admin', // Should be forced to 'customer'
      }),
    });
    const exploitJson = await exploitRes.json();
    record(
      'Admin Registration Block (Security Check)',
      exploitJson?.data?.role !== 'admin',
      `Assigned Role: ${exploitJson?.data?.role}`
    );

    // 8. Protected Route with valid token (/api/auth/me)
    const meRes = await fetch(`${baseURL}/auth/me`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    const meJson = await meRes.json();
    record('Protected Route Access (with JWT)', meRes.status === 200 && meJson?.data?.email === 'customer1@biterush.com');

    // 9. Protected Route rejection without token
    const noTokenRes = await fetch(`${baseURL}/auth/me`);
    record('Protected Route Rejection (without JWT)', noTokenRes.status === 401);

    // 10. Role-based Route Protection: Customer cannot access Admin Dashboard
    const adminForbiddenRes = await fetch(`${baseURL}/admin/dashboard`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    record('Role Guard: Customer blocked from Admin Dashboard', adminForbiddenRes.status === 403);

    // 11. Role-based Route Protection: Admin can access Admin Dashboard
    const adminAllowedRes = await fetch(`${baseURL}/admin/dashboard`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const adminDashJson = await adminAllowedRes.json();
    record(
      'Role Guard: Admin allowed on Admin Dashboard',
      adminAllowedRes.status === 200 && adminDashJson?.data?.totalUsers !== undefined,
      `Users: ${adminDashJson?.data?.totalUsers}, Revenue: ₹${adminDashJson?.data?.totalRevenue}`
    );

    // 12. Role-based Route Protection: Restaurant Owner routes
    const ownerMineRes = await fetch(`${baseURL}/restaurants/mine`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const ownerMineJson = await ownerMineRes.json();
    record(
      'Role Guard: Restaurant Owner accessed own restaurant',
      ownerMineRes.status === 200 && !!ownerMineJson?.data?._id,
      `Restaurant: ${ownerMineJson?.data?.name}`
    );

    // 13. Role-based Route Protection: Customer blocked from /restaurants/mine
    const customerMineRes = await fetch(`${baseURL}/restaurants/mine`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    record('Role Guard: Customer blocked from Restaurant Owner route', customerMineRes.status === 403);

    // 14. Delivery Partner route access
    const deliveryProfileRes = await fetch(`${baseURL}/delivery/profile`, {
      headers: { Authorization: `Bearer ${deliveryToken}` },
    });
    const deliveryProfileJson = await deliveryProfileRes.json();
    record(
      'Delivery Partner Profile access',
      deliveryProfileRes.status === 200 && deliveryProfileJson?.data?.vehicleType !== undefined,
      `Vehicle: ${deliveryProfileJson?.data?.vehicleType}`
    );

    console.log('\n=========================================');
    const passedCount = results.filter((r) => r.passed).length;
    console.log(`Summary: ${passedCount}/${results.length} tests passed.`);
    console.log('=========================================\n');

    process.exit(passedCount === results.length ? 0 : 1);
  } catch (error) {
    console.error('Test execution error:', error);
    process.exit(1);
  }
}

runTests();
