/* eslint-disable no-console */
// Step 2 migration: add delivery partner verification fields.
//
// Safety:
// - This script is additive. It never deletes documents or fields.
// - Before any change it writes a JSON backup of the deliverypartners and
//   notifications collections to server/backups/<timestamp>/.
// - Existing riders with isApproved true become verificationStatus 'approved'.
//   All other riders become 'pending'. isApproved itself is not changed.
// - Run with --dry-run to see counts without writing.

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const DeliveryPartner = require('../models/DeliveryPartner');
const Notification = require('../models/Notification');

const DRY_RUN = process.argv.includes('--dry-run');

const writeBackup = async () => {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const dir = path.join(__dirname, '..', 'backups', stamp);
  fs.mkdirSync(dir, { recursive: true });

  const partners = await DeliveryPartner.collection.find({}).toArray();
  const notifications = await Notification.collection.find({}).toArray();

  fs.writeFileSync(path.join(dir, 'deliverypartners.json'), JSON.stringify(partners, null, 2));
  fs.writeFileSync(path.join(dir, 'notifications.json'), JSON.stringify(notifications, null, 2));
  return { dir, partners: partners.length, notifications: notifications.length };
};

const run = async () => {
  await connectDB();

  const backup = await writeBackup();
  console.log(`Backup written to ${backup.dir} (${backup.partners} partners, ${backup.notifications} notifications)`);

  const missingStatus = { verificationStatus: { $exists: false } };
  const total = await DeliveryPartner.countDocuments({});
  const toApprove = await DeliveryPartner.countDocuments({ ...missingStatus, isApproved: true });
  const toPending = await DeliveryPartner.countDocuments({ ...missingStatus, isApproved: { $ne: true } });

  console.log(`Partners: ${total} total, ${toApprove} to mark approved, ${toPending} to mark pending`);

  if (DRY_RUN) {
    console.log('Dry run: no database changes made.');
    return;
  }

  const now = new Date();

  const approvedResult = await DeliveryPartner.updateMany(
    { ...missingStatus, isApproved: true },
    {
      $set: {
        verificationStatus: 'approved',
        reviewedAt: now,
      },
      $push: {
        verificationHistory: {
          status: 'approved',
          note: 'Migrated from legacy isApproved flag',
          by: null,
          at: now,
        },
      },
    }
  );

  const pendingResult = await DeliveryPartner.updateMany(
    { ...missingStatus, isApproved: { $ne: true } },
    {
      $set: {
        verificationStatus: 'pending',
      },
    }
  );

  // Ensure array/default fields exist on legacy records (additive only).
  await DeliveryPartner.updateMany({ verificationHistory: { $exists: false } }, { $set: { verificationHistory: [] } });
  await DeliveryPartner.updateMany(
    { 'documents.licenseFile': { $exists: false } },
    { $set: { 'documents.licenseFile': {}, 'documents.idProofFile': {} } }
  );
  await DeliveryPartner.updateMany({ profilePhoto: { $exists: false } }, { $set: { profilePhoto: {} } });

  console.log(`Updated: ${approvedResult.modifiedCount} approved, ${pendingResult.modifiedCount} pending.`);
  console.log('Migration complete. No documents or fields were deleted.');
};

run()
  .catch((error) => {
    console.error('Migration failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close().catch(() => {});
  });
