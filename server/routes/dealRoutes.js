const express = require('express');
const router = express.Router();
const { getActiveDeals } = require('../controllers/dealController');

// Public storefront deals. Admin CRUD lives under /api/admin/deals.
router.get('/', getActiveDeals);

module.exports = router;
