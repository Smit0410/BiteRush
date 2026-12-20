const express = require('express');
const router = express.Router();
const { getRecommendations } = require('../controllers/recommendationController');
const { optionalAuth } = require('../middleware/auth');

// Personalised when a customer token is supplied, popular picks otherwise.
router.get('/', optionalAuth, getRecommendations);

module.exports = router;
