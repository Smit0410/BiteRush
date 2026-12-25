const express = require('express');
const router = express.Router();
const {
  registerDeliveryPartner,
  getDeliveryProfile,
  updateDeliveryProfile,
  uploadVerificationDocument,
  submitVerification,
  toggleOnlineStatus,
  getAssignedDeliveries,
  acceptDelivery,
  updateDeliveryStatus,
  getDeliveryHistory,
  getEarnings,
  getAllDeliveryPartners,
  getDeliveryPartnerById,
  getDeliveryPartnerDocument,
  updatePartnerVerification,
  approveDeliveryPartner,
} = require('../controllers/deliveryController');
const { protect, restrictTo } = require('../middleware/auth');
const { privateUpload } = require('../middleware/privateUpload');

// Every rider endpoint is limited to the delivery_partner role, so a customer,
// owner or admin token can never read or change fleet data.
router.use(protect);

router.post('/register', restrictTo('delivery_partner'), registerDeliveryPartner);
router.get('/profile', restrictTo('delivery_partner'), getDeliveryProfile);
router.put('/profile', restrictTo('delivery_partner'), updateDeliveryProfile);
router.post('/documents', restrictTo('delivery_partner'), privateUpload.single('file'), uploadVerificationDocument);
router.post('/verification/submit', restrictTo('delivery_partner'), submitVerification);
router.put('/toggle-online', restrictTo('delivery_partner'), toggleOnlineStatus);
router.get('/assigned', restrictTo('delivery_partner'), getAssignedDeliveries);
router.put('/orders/:orderId/accept', restrictTo('delivery_partner'), acceptDelivery);
router.put('/orders/:orderId/status', restrictTo('delivery_partner'), updateDeliveryStatus);
router.get('/history', restrictTo('delivery_partner'), getDeliveryHistory);
router.get('/earnings', restrictTo('delivery_partner'), getEarnings);

// Admin delivery partner management
router.get('/all', restrictTo('admin'), getAllDeliveryPartners);
router.get('/:id/documents/:docType', restrictTo('admin'), getDeliveryPartnerDocument);
router.patch('/:id/verification', restrictTo('admin'), updatePartnerVerification);
router.put('/:id/approve', restrictTo('admin'), approveDeliveryPartner);
router.get('/:id', restrictTo('admin'), getDeliveryPartnerById);

module.exports = router;
