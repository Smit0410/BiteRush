/* eslint-disable no-console */
// Step 2 verification flow test. Uses unique test data and cleans up at the end.
// Run with the backend on http://localhost:5000.

require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const DeliveryPartner = require('./models/DeliveryPartner');
const Notification = require('./models/Notification');
const { removePrivateFile } = require('./middleware/privateUpload');

const baseURL = process.env.TEST_BASE_URL || 'http://localhost:5000/api';

let passed = 0;
let failed = 0;
const check = (name, ok, extra = '') => {
  if (ok) {
    passed += 1;
    console.log(`  PASS  ${name}`);
  } else {
    failed += 1;
    console.log(`  FAIL  ${name} ${extra}`);
  }
};

const api = async (path, { method = 'GET', token, body, formData, raw = false } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${baseURL}${path}`, {
    method,
    headers,
    body: formData || (body !== undefined ? JSON.stringify(body) : undefined),
  });
  if (raw) return { res, buffer: Buffer.from(await res.arrayBuffer()) };
  const json = await res.json().catch(() => ({}));
  return { status: res.status, ...json };
};

const login = async (email, password) => {
  const r = await api('/auth/login', { method: 'POST', body: { email, password } });
  if (r.status !== 200) throw new Error(`Login failed for ${email}: ${JSON.stringify(r)}`);
  return r.data.token;
};

const pngBytes = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

const run = async () => {
  await connectDB();

  const adminToken = await login('admin@biterush.com', 'Admin@123');
  const riderToken = await login('delivery1@biterush.com', 'Password@123');
  const customerToken = await login('customer1@biterush.com', 'Password@123');

  const stamp = Date.now();
  const email = `riderstep2.${stamp}@biterush.com`;
  const uploadedFiles = [];
  let testUserId = null;
  let testPartnerId = null;

  try {
    console.log('\n[1] Registration and legacy compatibility');
    const reg = await api('/auth/register', {
      method: 'POST',
      body: {
        name: 'Step Two Rider',
        email,
        phone: '9876500001',
        password: 'Password@123',
        role: 'delivery_partner',
        vehicleType: 'motorcycle',
        vehicleNumber: `GJ01ST${String(stamp).slice(-4)}`,
      },
    });
    check('New rider registers', reg.status === 201, JSON.stringify(reg));
    const newRiderToken = reg.data.token;
    testUserId = reg.data._id;
    testPartnerId = reg.data.deliveryPartner?._id;

    const newProfile = await api('/delivery/profile', { token: newRiderToken });
    check('New rider status is pending', newProfile.status === 200 && newProfile.data.verificationStatus === 'pending');
    check('New rider isApproved is false', newProfile.data.isApproved === false);

    const legacyProfile = await api('/delivery/profile', { token: riderToken });
    check(
      'Legacy approved rider migrated to approved',
      legacyProfile.status === 200 && legacyProfile.data.verificationStatus === 'approved' && legacyProfile.data.isApproved === true
    );

    console.log('\n[2] Access control and upload validation');
    const noAuth = await api('/delivery/profile');
    check('No token gets 401', noAuth.status === 401);

    const uploadForm = (type, name = 'doc.png', bytes = pngBytes, mime = 'image/png') => {
      const fd = new FormData();
      if (type) fd.append('type', type);
      fd.append('file', new Blob([bytes], { type: mime }), name);
      return fd;
    };

    const custUpload = await api('/delivery/documents', { method: 'POST', token: customerToken, formData: uploadForm('license') });
    check('Customer cannot upload rider document (403)', custUpload.status === 403);

    const riderAdminList = await api('/delivery/all', { token: riderToken });
    check('Rider cannot list all partners (403)', riderAdminList.status === 403);

    const badType = await api('/delivery/documents', { method: 'POST', token: newRiderToken, formData: uploadForm('passport') });
    check('Unknown document type rejected (400)', badType.status === 400);

    const badMime = await api('/delivery/documents', {
      method: 'POST',
      token: newRiderToken,
      formData: uploadForm('license', 'virus.exe', Buffer.from('MZ'), 'application/x-msdownload'),
    });
    check('Disallowed file type rejected (400)', badMime.status === 400);

    console.log('\n[3] Profile details, documents and submit');
    const missingSubmit = await api('/delivery/verification/submit', { method: 'POST', token: newRiderToken });
    check('Submit incomplete profile rejected (400)', missingSubmit.status === 400, missingSubmit.message);

    const update = await api('/delivery/profile', {
      method: 'PUT',
      token: newRiderToken,
      body: {
        vehicleType: 'motorcycle',
        vehicleNumber: `GJ01ST${String(stamp).slice(-4)}`,
        licenceNumber: 'GJ0120240001234',
        address: { line1: '12, Shanti Apartment', area: 'Navrangpura', city: 'Ahmedabad', state: 'Gujarat', pincode: '380009' },
      },
    });
    check('Rider can save licence and address', update.status === 200 && update.data.licenceNumber === 'GJ0120240001234' && update.data.address?.pincode === '380009');

    const hijack = await api('/delivery/profile', {
      method: 'PUT',
      token: newRiderToken,
      body: { vehicleType: 'motorcycle', vehicleNumber: `GJ01ST${String(stamp).slice(-4)}`, isApproved: true, verificationStatus: 'approved' },
    });
    check('Rider cannot self-approve', hijack.status === 200 && hijack.data.isApproved === false && hijack.data.verificationStatus === 'pending');

    for (const type of ['profilePhoto', 'license', 'idProof']) {
      const up = await api('/delivery/documents', { method: 'POST', token: newRiderToken, formData: uploadForm(type) });
      if (up.status === 200) {
        const meta = type === 'profilePhoto' ? up.data.profilePhoto : up.data.documents?.[`${type}File`];
        check(`Upload ${type} works`, Boolean(meta?.uploaded));
        if (up.data.documents?.[`${type}File`]?.filename) uploadedFiles.push(up.data.documents[`${type}File`].filename);
        const profileAfter = await api('/delivery/profile', { token: newRiderToken });
        const raw = JSON.stringify(profileAfter);
        check(`Response hides internal filename for ${type}`, !raw.includes('filename'));
      } else {
        check(`Upload ${type} works`, false, JSON.stringify(up));
      }
    }

    const submit = await api('/delivery/verification/submit', { method: 'POST', token: newRiderToken });
    check('Submit moves to under_review', submit.status === 200 && submit.data.verificationStatus === 'under_review');
    check('History records submission', submit.data.verificationHistory?.some((h) => h.status === 'under_review'));

    const doubleSubmit = await api('/delivery/verification/submit', { method: 'POST', token: newRiderToken });
    check('Second submit while under review rejected (400)', doubleSubmit.status === 400);

    const onlineWhileReview = await api('/delivery/toggle-online', { method: 'PUT', token: newRiderToken });
    check('Rider cannot go online while under review (403)', onlineWhileReview.status === 403);

    const adminNotif = await api('/notifications', { token: adminToken });
    check(
      'Admin receives verification notification',
      adminNotif.status === 200 && adminNotif.data.notifications.some((n) => n.type === 'verification')
    );

    console.log('\n[4] Admin review and private document access');
    const queue = await api('/delivery/all?verificationStatus=under_review&limit=100', { token: adminToken });
    check('Admin queue lists submitted rider', queue.status === 200 && queue.data.partners.some((p) => p._id === testPartnerId));

    const detail = await api(`/delivery/${testPartnerId}`, { token: adminToken });
    check('Admin gets rider detail with licence and address', detail.status === 200 && detail.data.licenceNumber === 'GJ0120240001234');
    check('Admin detail hides filenames', !JSON.stringify(detail).includes('filename'));

    const adminDoc = await api(`/delivery/${testPartnerId}/documents/license`, { token: adminToken, raw: true });
    check(
      'Admin can stream licence document',
      adminDoc.res.status === 200 && adminDoc.res.headers.get('content-type')?.includes('image/png') && adminDoc.buffer.equals(pngBytes)
    );
    check('Document response is private, no-store', adminDoc.res.headers.get('cache-control')?.includes('no-store'));

    const custDoc = await api(`/delivery/${testPartnerId}/documents/license`, { token: customerToken, raw: true });
    check('Customer cannot stream documents (403)', custDoc.res.status === 403);
    const riderDoc = await api(`/delivery/${testPartnerId}/documents/license`, { token: newRiderToken, raw: true });
    check('Rider cannot stream documents (403)', riderDoc.res.status === 403);
    const anonDoc = await api(`/delivery/${testPartnerId}/documents/license`, { raw: true });
    check('Anonymous cannot stream documents (401)', anonDoc.res.status === 401);
    const badDocType = await api(`/delivery/${testPartnerId}/documents/..%2f..%2fetc`, { token: adminToken, raw: true });
    check('Bad document type rejected (400/404)', [400, 404].includes(badDocType.res.status));

    const publicLeak = await fetch(`http://localhost:5000/private_uploads/${detail.data.documents?.licenseFile?.originalName || 'x'}`);
    check('Private uploads not served publicly', publicLeak.status === 404);
    const staticLeak = await fetch(`http://localhost:5000/private_uploads/anything.png`);
    check('No static route for private folder', staticLeak.status === 404);

    const noReason = await api(`/delivery/${testPartnerId}/verification`, { method: 'PATCH', token: adminToken, body: { status: 'rejected' } });
    check('Reject without reason rejected (400)', noReason.status === 400);

    const reject = await api(`/delivery/${testPartnerId}/verification`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'rejected', reason: 'Licence photo is not readable' },
    });
    check('Admin rejects with reason', reject.status === 200 && reject.data.verificationStatus === 'rejected' && reject.data.isApproved === false);
    check('Rejection reason stored', reject.data.rejectionReason === 'Licence photo is not readable');

    const onlineAfterReject = await api('/delivery/toggle-online', { method: 'PUT', token: newRiderToken });
    check('Rejected rider cannot go online (403)', onlineAfterReject.status === 403);

    console.log('\n[5] Resubmission and approval');
    const resubmit = await api('/delivery/verification/submit', { method: 'POST', token: newRiderToken });
    check('Rider can resubmit after rejection', resubmit.status === 200 && resubmit.data.verificationStatus === 'under_review');

    const resubReq = await api(`/delivery/${testPartnerId}/verification`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'resubmission_required', reason: 'Upload a clear ID proof' },
    });
    check('Admin can request resubmission', resubReq.status === 200 && resubReq.data.verificationStatus === 'resubmission_required');

    await api('/delivery/verification/submit', { method: 'POST', token: newRiderToken });
    const approve = await api(`/delivery/${testPartnerId}/verification`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'approved' },
    });
    check('Admin approves rider', approve.status === 200 && approve.data.verificationStatus === 'approved' && approve.data.isApproved === true);
    check('Review + approval recorded in history', approve.data.verificationHistory?.filter((h) => h.status === 'approved').length >= 1);

    const onlineAfterApprove = await api('/delivery/toggle-online', { method: 'PUT', token: newRiderToken });
    check('Approved rider can go online', onlineAfterApprove.status === 200 && onlineAfterApprove.data.isOnline === true);
    await api('/delivery/toggle-online', { method: 'PUT', token: newRiderToken });

    const uploadAfterApprove = await api('/delivery/documents', { method: 'POST', token: newRiderToken, formData: uploadForm('license') });
    check('Approved rider cannot replace documents (400)', uploadAfterApprove.status === 400);

    const riderNotifs = await api('/notifications', { token: newRiderToken });
    check(
      'Rider receives verification notifications',
      riderNotifs.status === 200 && riderNotifs.data.notifications.some((n) => n.type === 'verification')
    );

    const legacyApproveRoute = await api(`/delivery/${testPartnerId}/approve`, { method: 'PUT', token: adminToken });
    check('Legacy approve endpoint still works', legacyApproveRoute.status === 200 && legacyApproveRoute.data.isApproved === true);
  } finally {
    // Clean up the test account and files so the dev database stays tidy.
    if (testUserId) {
      const partner = await DeliveryPartner.findOne({ user: testUserId });
      if (partner) {
        const files = [
          partner.documents?.licenseFile?.filename,
          partner.documents?.idProofFile?.filename,
          partner.profilePhoto?.filename,
        ].filter(Boolean);
        files.forEach(removePrivateFile);
        await DeliveryPartner.deleteOne({ _id: partner._id });
      }
      await Notification.deleteMany({ user: testUserId });
      await User.deleteOne({ _id: testUserId });
    }
    // Admin notification created by this test
    if (testPartnerId) {
      await Notification.deleteMany({ 'data.partnerId': testPartnerId });
    }
  }

  console.log(`\nStep 2 tests: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exitCode = 1;
};

run()
  .catch((error) => {
    console.error('Test run failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close().catch(() => {});
  });
