import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const {
  serializeDonationForViewer,
  canAccessNonAvailableDonation,
} = require('../server/utils/donationPrivacy.js');
const {
  buildOrderFulfillment,
  buildWeeklyRevenue,
  calculateCompletionRate,
} = require('../server/utils/analyticsHelpers.js');
const { normalizePartnerVerification } = require('../server/utils/deliveryVerification.js');
const { formatDeliveryTime } = await import('../client/src/utils/deliveryTime.js');

const donorUser = { _id: 'donor1', role: 'customer' };
const claimantUser = { _id: 'claimant1', role: 'customer' };
const otherUser = { _id: 'other1', role: 'customer' };
const adminUser = { _id: 'admin1', role: 'admin' };

const claimedDonation = {
  _id: 'donation1',
  foodName: 'Surplus Meal',
  description: 'Fresh food',
  quantity: 10,
  unit: 'plates',
  foodType: 'veg',
  pickupAddress: { area: 'Navrangpura', line1: 'Test pickup street' },
  availableFrom: new Date('2026-12-23T10:00:00Z'),
  availableTill: new Date('2026-12-23T18:00:00Z'),
  images: [],
  status: 'claimed',
  donor: {
    _id: 'donor1',
    name: 'Test Donor',
    email: 'donor@example.test',
    phone: '9000000001',
    avatar: '',
  },
  claimedBy: {
    _id: 'claimant1',
    name: 'Test Claimant',
    email: 'claimant@example.test',
    phone: '9000000002',
  },
  contactName: 'Test Pickup Contact',
  contactPhone: '9000000003',
  rewardIssued: false,
  createdAt: new Date('2026-12-23T09:00:00Z'),
  updatedAt: new Date('2026-12-23T11:00:00Z'),
};

const availableDonation = {
  ...claimedDonation,
  _id: 'donation2',
  status: 'available',
  claimedBy: null,
  contactName: 'Test Pickup Contact',
  contactPhone: '9000000003',
};

test('SEC-P1-01: public donation serializer hides donor and contact PII', () => {
  for (const viewer of [null, undefined, otherUser]) {
    const safe = serializeDonationForViewer(availableDonation, viewer);
    assert.equal(safe.foodName, 'Surplus Meal');
    assert.equal(safe.donor.name, 'Test Donor');
    assert.equal('contactName' in safe, false);
    assert.equal('contactPhone' in safe, false);
    assert.equal('email' in safe.donor, false);
    assert.equal('phone' in safe.donor, false);
    assert.equal('claimedBy' in safe, false);
    assert.equal(JSON.stringify(safe).includes('example.test'), false);
    assert.equal(JSON.stringify(safe).includes('9000000001'), false);
    assert.equal(JSON.stringify(safe).includes('9000000003'), false);
  }
});

test('SEC-P1-01: admin receives full legitimate contact details', () => {
  const full = serializeDonationForViewer(claimedDonation, adminUser);
  assert.equal(full.contactName, 'Test Pickup Contact');
  assert.equal(full.contactPhone, '9000000003');
  assert.equal(full.donor.email, 'donor@example.test');
  assert.equal(full.donor.phone, '9000000001');
  assert.equal(full.claimedBy.email, 'claimant@example.test');
  assert.equal(full.claimedBy.phone, '9000000002');
});

test('SEC-P1-01: donor receives pickup contact and claimant contact details', () => {
  const safe = serializeDonationForViewer(claimedDonation, donorUser);
  assert.equal(safe.contactName, 'Test Pickup Contact');
  assert.equal(safe.contactPhone, '9000000003');
  assert.equal(safe.claimedBy.phone, '9000000002');
  assert.equal(safe.claimedBy.email, 'claimant@example.test');
  assert.equal('email' in safe.donor, false);
  assert.equal('phone' in safe.donor, false);
});

test('SEC-P1-01: claimant receives pickup contact but no extra donor PII', () => {
  const safe = serializeDonationForViewer(claimedDonation, claimantUser);
  assert.equal(safe.contactName, 'Test Pickup Contact');
  assert.equal(safe.contactPhone, '9000000003');
  assert.equal('claimedBy' in safe, false);
  assert.equal('email' in safe.donor, false);
  assert.equal('phone' in safe.donor, false);
});

test('SEC-P1-01: only admin, donor, claimant can open non-available donations', () => {
  assert.equal(canAccessNonAvailableDonation(claimedDonation, null), false);
  assert.equal(canAccessNonAvailableDonation(claimedDonation, otherUser), false);
  assert.equal(canAccessNonAvailableDonation(claimedDonation, adminUser), true);
  assert.equal(canAccessNonAvailableDonation(claimedDonation, donorUser), true);
  assert.equal(canAccessNonAvailableDonation(claimedDonation, claimantUser), true);
});

test('BUG-P1-02: admin fulfillment breakdown uses real order status counts', () => {
  const result = buildOrderFulfillment({
    delivered: 3,
    picked_up: 1,
    on_the_way: 1,
    pending: 1,
    confirmed: 1,
    preparing: 1,
    ready: 1,
    cancelled: 1,
  });
  assert.deepEqual(
    result.map((item) => [item.status, item.count, item.percentage]),
    [
      ['Delivered', 3, 30],
      ['In Delivery', 2, 20],
      ['Kitchen Preparing', 4, 40],
      ['Cancelled', 1, 10],
    ]
  );

  const empty = buildOrderFulfillment({});
  assert.equal(empty.every((item) => item.count === 0 && item.percentage === 0), true);
});

test('BUG-P1-03: weekly revenue chart comes from delivered orders', () => {
  const reference = new Date(2026, 11, 23, 12, 0, 0);
  const series = buildWeeklyRevenue(
    [
      { status: 'delivered', total: 300, createdAt: new Date(2026, 11, 23, 10, 0, 0) },
      { status: 'delivered', total: 150, createdAt: new Date(2026, 11, 22, 10, 0, 0) },
      { status: 'cancelled', total: 999, createdAt: new Date(2026, 11, 23, 10, 0, 0) },
      { status: 'delivered', total: 500, createdAt: new Date(2026, 11, 10, 10, 0, 0) },
    ],
    reference
  );
  assert.equal(series.length, 7);
  assert.deepEqual(series[series.length - 1], { day: 'Wed', revenue: 300, height: '100%' });
  assert.deepEqual(series[series.length - 2], { day: 'Tue', revenue: 150, height: '50%' });
  assert.equal(series.slice(0, 5).every((item) => item.revenue === 0 && item.height === '0%'), true);

  const empty = buildWeeklyRevenue([], reference);
  assert.equal(empty.length, 7);
  assert.equal(empty.every((item) => item.revenue === 0 && item.height === '0%'), true);
});

test('BUG-P1-03: completion rate uses real order counts and handles empty data', () => {
  assert.equal(calculateCompletionRate(4, 3), 75);
  assert.equal(calculateCompletionRate(0, 0), 0);
  assert.equal(calculateCompletionRate(3, 5), 100);
  assert.equal(calculateCompletionRate(5, 0), 0);
});

test('BUG-P1-04: legacy approved riders normalize to approved status', () => {
  assert.deepEqual(
    normalizePartnerVerification({ isApproved: true, verificationStatus: 'pending' }),
    { verificationStatus: 'approved', isApproved: true }
  );
  assert.deepEqual(
    normalizePartnerVerification({ isApproved: false, verificationStatus: 'pending' }),
    { verificationStatus: 'pending', isApproved: false }
  );
  assert.deepEqual(
    normalizePartnerVerification({ isApproved: true, verificationStatus: 'rejected' }),
    { verificationStatus: 'rejected', isApproved: false }
  );
  assert.deepEqual(
    normalizePartnerVerification({ isApproved: true }),
    { verificationStatus: 'approved', isApproved: true }
  );
  assert.deepEqual(
    normalizePartnerVerification({}),
    { verificationStatus: 'pending', isApproved: false }
  );
});

test('BUG-P1-06: delivery time formatter never duplicates mins', () => {
  assert.equal(formatDeliveryTime('25-35 mins'), '25-35 mins');
  assert.equal(formatDeliveryTime('30-40 Mins'), '30-40 mins');
  assert.equal(formatDeliveryTime('30-40'), '30-40 mins');
  assert.equal(formatDeliveryTime(''), '30-40 mins');
  assert.equal(formatDeliveryTime(null), '30-40 mins');
});
