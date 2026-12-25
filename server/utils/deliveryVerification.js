// Legacy delivery partners can have isApproved=true while the newer
// verificationStatus field still holds its schema default "pending".
// keep both fields consistent in API responses so Fleet Management and the
// Rider Approvals queue show the same effective state.
const normalizePartnerVerification = (partner = {}) => {
  let verificationStatus =
    partner.verificationStatus || (partner.isApproved ? 'approved' : 'pending');

  if (partner.isApproved && verificationStatus === 'pending') {
    verificationStatus = 'approved';
  }

  return {
    verificationStatus,
    isApproved: verificationStatus === 'approved',
  };
};

module.exports = { normalizePartnerVerification };
