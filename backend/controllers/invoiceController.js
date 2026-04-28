// ============================================================
// BrightSmile Dental Clinic - Invoice Controller
// ============================================================

const { pool } = require('../config/database');

/**
 * GET /api/invoices
 * Get all invoices with filters
 */
const getAllInvoices = async (req, res, next) => {
  try {
    const { start_date, end_date, status, patient_id, page = 1, limit = 50 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let query = `
      SELECT 
        i.*,
        p.full_name as patient_name, p.phone as patient_phone,
        d.name as doctor_name,
        s.name as service_name,
        a.appointment_date, a.start_time, a.end_time, a.status as appointment_status
      FROM invoices i
      JOIN patients p ON i.patient_id = p.id
      JOIN services s ON i.service_id = s.id
      JOIN appointments a ON i.appointment_id = a.id
      JOIN doctors d ON a.doctor_id = d.id
      WHERE 1=1
    `;
    const params = [];

    if (start_date) {
      query += ' AND i.invoice_date >= ?';
      params.push(start_date);
    }
    if (end_date) {
      query += ' AND i.invoice_date <= ?';
      params.push(end_date);
    }
    if (status) {
      query += ' AND i.status = ?';
      params.push(status);
    }
    if (patient_id) {
      query += ' AND i.patient_id = ?';
      params.push(patient_id);
    }

    query += ' ORDER BY i.invoice_date DESC, i.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const [rows] = await pool.execute(query, params);

    res.json({
      success: true,
      data: rows,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/invoices/:id
 * Get single invoice
 */
const getInvoiceById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.execute(
      `SELECT 
        i.*,
        p.full_name as patient_name, p.phone as patient_phone, p.email as patient_email,
        d.name as doctor_name,
        s.name as service_name, s.default_duration,
        a.appointment_date, a.start_time, a.end_time, a.status as appointment_status, a.duration
       FROM invoices i
       JOIN patients p ON i.patient_id = p.id
       JOIN services s ON i.service_id = s.id
       JOIN appointments a ON i.appointment_id = a.id
       JOIN doctors d ON a.doctor_id = d.id
       WHERE i.id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Invoice not found.',
      });
    }

    res.json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/invoices/:id
 * Update invoice payment status
 */
const updateInvoice = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { amount_paid, status, notes } = req.body;

    const [existing] = await pool.execute(
      'SELECT * FROM invoices WHERE id = ?',
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Invoice not found.',
      });
    }

    const invoice = existing[0];
    let newAmountPaid = amount_paid !== undefined ? parseFloat(amount_paid) : parseFloat(invoice.amount_paid);
    let newStatus = status;

    // Auto-determine status based on amount paid
    if (!newStatus) {
      if (newAmountPaid <= 0) {
        newStatus = 'Unpaid';
      } else if (newAmountPaid >= parseFloat(invoice.amount)) {
        newStatus = 'Paid';
        newAmountPaid = parseFloat(invoice.amount); // Cap at invoice amount
      } else {
        newStatus = 'Partial';
      }
    }

    await pool.execute(
      `UPDATE invoices SET amount_paid = ?, status = ?, notes = ? WHERE id = ?`,
      [
        newAmountPaid,
        newStatus,
        notes !== undefined ? notes : invoice.notes,
        id,
      ]
    );

    // If invoice is paid, update appointment status to Completed
    if (newStatus === 'Paid') {
      await pool.execute(
        "UPDATE appointments SET status = 'Completed' WHERE id = ?",
        [invoice.appointment_id]
      );
    }

    const [updated] = await pool.execute(
      `SELECT i.*, p.full_name as patient_name, s.name as service_name
       FROM invoices i
       JOIN patients p ON i.patient_id = p.id
       JOIN services s ON i.service_id = s.id
       WHERE i.id = ?`,
      [id]
    );

    res.json({
      success: true,
      message: 'Invoice updated successfully.',
      data: updated[0],
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/invoices/revenue/daily
 * Get daily revenue stats
 */
const getDailyRevenue = async (req, res, next) => {
  try {
    const { date } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];

    const [rows] = await pool.execute(
      `SELECT 
        COALESCE(SUM(amount_paid), 0) as total_revenue,
        COALESCE(SUM(amount), 0) as total_billed,
        COUNT(*) as total_invoices,
        SUM(CASE WHEN status = 'Paid' THEN 1 ELSE 0 END) as paid_count,
        SUM(CASE WHEN status = 'Unpaid' THEN 1 ELSE 0 END) as unpaid_count,
        SUM(CASE WHEN status = 'Partial' THEN 1 ELSE 0 END) as partial_count
       FROM invoices 
       WHERE invoice_date = ?`,
      [targetDate]
    );

    res.json({
      success: true,
      data: {
        date: targetDate,
        ...rows[0],
        total_revenue: parseFloat(rows[0].total_revenue),
        total_billed: parseFloat(rows[0].total_billed),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/invoices/revenue/monthly
 * Get monthly revenue stats
 */
const getMonthlyRevenue = async (req, res, next) => {
  try {
    const { year, month } = req.query;
    const targetYear = year || new Date().getFullYear();
    const targetMonth = month || new Date().getMonth() + 1;

    const [rows] = await pool.execute(
      `SELECT 
        COALESCE(SUM(amount_paid), 0) as total_revenue,
        COALESCE(SUM(amount), 0) as total_billed,
        COUNT(*) as total_invoices,
        SUM(CASE WHEN status = 'Paid' THEN 1 ELSE 0 END) as paid_count,
        SUM(CASE WHEN status = 'Unpaid' THEN 1 ELSE 0 END) as unpaid_count,
        SUM(CASE WHEN status = 'Partial' THEN 1 ELSE 0 END) as partial_count
       FROM invoices 
       WHERE YEAR(invoice_date) = ? AND MONTH(invoice_date) = ?`,
      [targetYear, targetMonth]
    );

    // Daily breakdown for the month
    const [dailyData] = await pool.execute(
      `SELECT 
        DAY(invoice_date) as day,
        COALESCE(SUM(amount_paid), 0) as revenue,
        COUNT(*) as invoice_count
       FROM invoices 
       WHERE YEAR(invoice_date) = ? AND MONTH(invoice_date) = ?
       AND status IN ('Paid', 'Partial')
       GROUP BY DAY(invoice_date)
       ORDER BY day ASC`,
      [targetYear, targetMonth]
    );

    res.json({
      success: true,
      data: {
        year: targetYear,
        month: targetMonth,
        summary: {
          ...rows[0],
          total_revenue: parseFloat(rows[0].total_revenue),
          total_billed: parseFloat(rows[0].total_billed),
        },
        dailyBreakdown: dailyData,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllInvoices,
  getInvoiceById,
  updateInvoice,
  getDailyRevenue,
  getMonthlyRevenue,
};
