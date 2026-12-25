// Response shaping for donation endpoints. Public callers must never receive
// donor/claimant email addresses, phone numbers, or private contact fields.
const toIdString = (value) => {
  if (!value) return '';
  if (typeof value === 'object') return String(value._id || value.id || '');
  return String(value);
};

const serializePublicDonor = (donor) => {
  if (!donor || typeof donor !== 'object') return donor;
  return {
    _id: donor._id,
    name: donor.name,
    avatar: donor.avatar,
  };
};

// Admin users can view every donation. The donor and the claimant may view a
// donation after it is no longer available so they can coordinate pickup.
const canAccessNonAvailableDonation = (donation, viewer) => {
  if (!donation || !viewer) return false;
  if (viewer.role === 'admin') return true;
  const viewerId = toIdString(viewer);
  if (!viewerId) return false;
  return (
    viewerId === toIdString(donation.donor) ||
    viewerId === toIdString(donation.claimedBy)
  );
};

const serializeDonationForViewer = (donation, viewer = null) => {
  if (!donation) return donation;

  const obj = typeof donation.toObject === 'function' ? donation.toObject() : { ...donation };

  // Admins need full contact details for moderation and support.
  if (viewer?.role === 'admin') return obj;

  const safe = {
    _id: obj._id,
    foodName: obj.foodName,
    description: obj.description,
    quantity: obj.quantity,
    unit: obj.unit,
    foodType: obj.foodType,
    pickupAddress: obj.pickupAddress,
    availableFrom: obj.availableFrom,
    availableTill: obj.availableTill,
    images: Array.isArray(obj.images) ? obj.images : [],
    status: obj.status,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
    donor: serializePublicDonor(obj.donor),
  };

  if (obj.status !== 'available') {
    safe.claimedAt = obj.claimedAt || null;
    safe.completedAt = obj.completedAt || null;
  }

  const viewerId = toIdString(viewer);
  const isDonor = Boolean(viewerId && viewerId === toIdString(obj.donor));
  const isClaimant = Boolean(viewerId && viewerId === toIdString(obj.claimedBy));

  if (isDonor || isClaimant) {
    // Donor and claimant need the pickup contact to complete the handover.
    safe.contactName = obj.contactName;
    safe.contactPhone = obj.contactPhone;
  }

  if (isDonor) {
    safe.rewardIssued = obj.rewardIssued;
    if (obj.claimedBy && typeof obj.claimedBy === 'object') {
      safe.claimedBy = {
        _id: obj.claimedBy._id,
        name: obj.claimedBy.name,
        email: obj.claimedBy.email,
        phone: obj.claimedBy.phone,
      };
    }
  }

  return safe;
};

module.exports = {
  canAccessNonAvailableDonation,
  serializeDonationForViewer,
};
