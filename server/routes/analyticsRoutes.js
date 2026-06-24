const express = require('express');
const router = express.Router();
const { getUserAnalytics, getAttemptReview, getUserHistory } = require('../controllers/analyticsController');
const { verifyToken } = require('../middlewares/verifyToken');

// GET /api/analytics/user -> lifetime stats + accuracy by difficulty
router.get('/user', verifyToken, getUserAnalytics);

// GET /api/analytics/history -> recent attempt list
router.get('/history', verifyToken, getUserHistory);

// GET /api/analytics/attempts/:id -> detailed review of a single attempt
router.get('/attempts/:id', verifyToken, getAttemptReview);

module.exports = router;
