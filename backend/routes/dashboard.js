const express = require('express');
const router = express.Router();
const { getDashboardStats, getRevenueData } = require('../controllers/dashboardController');
const { authenticateToken } = require('../middleware/auth');

router.get('/stats', authenticateToken, getDashboardStats);
router.get('/revenue', authenticateToken, getRevenueData);

module.exports = router;
