// ============================================================
// BrightSmile Dental Clinic - Dashboard Controller
// ============================================================

const { pool } = require('../config/database');

/**
 * GET /api/dashboard/stats
 * Get dashboard statistics
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const today = new Date().toISOString().split('T')[0];

    // Total patients
    const [patientCount] = await pool.execute(
      'SELECT COUNT(*) as total FROM patients'
    );

    // Today's appointments
    const [todayAppointments] = await pool.execute(
      `SELECT COUNT(*) as total FROM appointments 
       WHERE appointment_date = ? AND status != 'Cancelled'`,
      [today]
    );

    // Today's revenue (paid invoices)
    const [todayRevenue] = await pool.execute(
      `SELECT COALESCE(SUM(amount_paid), 0) as total 
       FROM invoices 
       WHERE invoice_date = ? AND status IN ('Paid', 'Partial')`,
      [today]
    );

    // Monthly revenue for current month
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth() + 1;
    const [monthlyRevenue] = await pool.execute(
      `SELECT COALESCE(SUM(amount_paid), 0) as total 
       FROM invoices 
       WHERE YEAR(invoice_date) = ? AND MONTH(invoice_date) = ? 
       AND status IN ('Paid', 'Partial')`,
      [currentYear, currentMonth]
    );

    // Monthly revenue chart data (last 12 months)
    const [monthlyChartData] = await pool.execute(
      `SELECT 
        DATE_FORMAT(invoice_date, '%Y-%m') as month,
        COALESCE(SUM(amount_paid), 0) as revenue,
        COUNT(*) as invoice_count
       FROM invoices 
       WHERE invoice_date >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
       AND status IN ('Paid', 'Partial')
       GROUP BY DATE_FORMAT(invoice_date, '%Y-%m')
       ORDER BY month ASC`
    );

    // Tomorrow's appointments
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    const [tomorrowAppointments] = await pool.execute(
      `SELECT 
        a.id, a.start_time, a.end_time, a.status, a.notes,
        p.full_name as patient_name, p.phone as patient_phone,
        d.name as doctor_name,
        s.name as service_name, s.price as service_price
       FROM appointments a
       JOIN patients p ON a.patient_id = p.id
       JOIN doctors d ON a.doctor_id = d.id
       JOIN services s ON a.service_id = s.id
       WHERE a.appointment_date = ? AND a.status != 'Cancelled'
       ORDER BY a.start_time ASC`,
      [tomorrowStr]
    );

    // Recent appointments (today)
    const [todayAppointmentsList] = await pool.execute(
      `SELECT 
        a.id, a.start_time, a.end_time, a.status, a.appointment_date,
        p.full_name as patient_name, p.phone as patient_phone,
        d.name as doctor_name,
        s.name as service_name, s.price as service_price
       FROM appointments a
       JOIN patients p ON a.patient_id = p.id
       JOIN doctors d ON a.doctor_id = d.id
       JOIN services s ON a.service_id = s.id
       WHERE a.appointment_date = ? AND a.status != 'Cancelled'
       ORDER BY a.start_time ASC`,
      [today]
    );

    res.json({
      success: true,
      data: {
        stats: {
          totalPatients: patientCount[0].total,
          todayAppointments: todayAppointments[0].total,
          todayRevenue: parseFloat(todayRevenue[0].total),
          monthlyRevenue: parseFloat(monthlyRevenue[0].total),
        },
        monthlyChartData,
        tomorrowAppointments,
        todayAppointmentsList,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/dashboard/revenue
 * Get monthly revenue data for charts
 */
const getRevenueData = async (req, res, next) => {
  try {
    const months = parseInt(req.query.months) || 6;

    const [revenueData] = await pool.execute(
      `SELECT 
        DATE_FORMAT(invoice_date, '%Y-%m') as month,
        COALESCE(SUM(amount_paid), 0) as revenue,
        COUNT(*) as invoice_count
       FROM invoices 
       WHERE invoice_date >= DATE_SUB(CURDATE(), INTERVAL ? MONTH)
       AND status IN ('Paid', 'Partial')
       GROUP BY DATE_FORMAT(invoice_date, '%Y-%m')
       ORDER BY month ASC`,
      [months]
    );

    res.json({
      success: true,
      data: revenueData,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboardStats, getRevenueData };
