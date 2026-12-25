const mongoose = require('mongoose');

// Metadata for a file saved in the private upload folder. The stored filename is
// internal and is never exposed to clients; admins stream it through an
// authenticated endpoint.
const storedFileSchema = new mongoose.Schema(
  {
    filename: { type: String, default: '' },
    originalName: { type: String, default: '' },
    mimeType: { type: String, default: '' },
    size: { type: Number, default: 0 },
    uploadedAt: { type: Date, default: null },
  },
  { _id: false }
);

const historyEntrySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ['pending', 'under_review', 'approved', 'rejected', 'resubmission_required'],
      required: true,
    },
    note: { type: String, default: '' },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const VERIFICATION_STATUSES = [
  'pending',
  'under_review',
  'approved',
  'rejected',
  'resubmission_required',
];

const deliveryPartnerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    vehicleType: {
      type: String,
      enum: ['bike', 'cycle', 'scooter', 'motorcycle', 'bicycle'],
      required: true,
    },
    vehicleNumber: { type: String, default: '' },
    // Legacy flag kept in sync with verificationStatus === 'approved' so older
    // code paths (order assignment, online toggle) keep working unchanged.
    isApproved: { type: Boolean, default: false },
    verificationStatus: {
      type: String,
      enum: VERIFICATION_STATUSES,
      default: 'pending',
      index: true,
    },
    licenceNumber: { type: String, default: '' },
    address: {
      line1: { type: String, default: '' },
      area: { type: String, default: '' },
      city: { type: String, default: 'Ahmedabad' },
      state: { type: String, default: 'Gujarat' },
      pincode: { type: String, default: '' },
    },
    profilePhoto: { type: storedFileSchema, default: () => ({}) },
    // licenseFile / idProofFile are private file metadata. The legacy string
    // fields are kept for old records only and are no longer written.
    documents: {
      license: { type: String, default: '' },
      idProof: { type: String, default: '' },
      licenseFile: { type: storedFileSchema, default: () => ({}) },
      idProofFile: { type: storedFileSchema, default: () => ({}) },
    },
    verificationHistory: { type: [historyEntrySchema], default: [] },
    rejectionReason: { type: String, default: '' },
    submittedAt: { type: Date, default: null },
    reviewedAt: { type: Date, default: null },
    isOnline: { type: Boolean, default: false },
    currentOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
    },
    totalDeliveries: { type: Number, default: 0 },
    totalEarnings: { type: Number, default: 0 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
  },
  { timestamps: true }
);

deliveryPartnerSchema.statics.VERIFICATION_STATUSES = VERIFICATION_STATUSES;

module.exports = mongoose.model('DeliveryPartner', deliveryPartnerSchema);
