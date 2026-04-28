const express = require('express');
const router = express.Router();
const {
  getAllInvoices,
  getInvoiceById,
  updateInvoice,
  getDailyRevenue,
  getMonthlyRevenue,
} = require('../controllers/invoiceController');
const { authenticateToken } = require('../middleware/auth');

router.use(authenticateToken);

router.get('/', getAllInvoices);
router.get('/revenue/daily', getDailyRevenue);
router.get('/revenue/monthly', getMonthlyRevenue);
router.get('/:id', getInvoiceById);
router.put('/:id', updateInvoice);
router.put('/:id/payment', updateInvoice);

module.exports = router;
