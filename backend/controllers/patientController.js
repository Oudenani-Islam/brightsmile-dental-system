// ============================================================
// BrightSmile Dental Clinic - Patient Controller
// ============================================================

const { pool } = require('../config/database');

/**
 * GET /api/patients
 * Get all patients with optional search
 */
const getAllPatients = async (req, res, next) => {
  try {
    const { search, page = 1, limit = 50 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let query = `
      SELECT p.*,
        COUNT(a.id) as total_appointments,
        MAX(a.appointment_date) as last_appointment
      FROM patients p
      LEFT JOIN appointments a ON p.id = a.patient_id
    `;
    const params = [];

    if (search) {
      query += ` WHERE p.full_name LIKE ? OR p.phone LIKE ? OR p.email LIKE ?`;
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    query += ` GROUP BY p.id ORDER BY p.full_name ASC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), offset);

    const [rows] = await pool.execute(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM patients';
    const countParams = [];
    if (search) {
      countQuery += ' WHERE full_name LIKE ? OR phone LIKE ? OR email LIKE ?';
      const searchTerm = `%${search}%`;
      countParams.push(searchTerm, searchTerm, searchTerm);
    }

    const [countResult] = await pool.execute(countQuery, countParams);

    res.json({
      success: true,
      data: rows,
      pagination: {
        total: countResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(countResult[0].total / parseInt(limit)),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/patients/:id
 * Get single patient with appointment history
 */
const getPatientById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.execute(
      'SELECT * FROM patients WHERE id = ?',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found.',
      });
    }

    // Get appointment history
    const [appointments] = await pool.execute(
      `SELECT 
        a.id, a.appointment_date, a.start_time, a.end_time, a.status, a.notes,
        d.name as doctor_name,
        s.name as service_name, s.price as service_price,
        i.status as invoice_status, i.amount, i.amount_paid
       FROM appointments a
       JOIN doctors d ON a.doctor_id = d.id
       JOIN services s ON a.service_id = s.id
       LEFT JOIN invoices i ON a.id = i.appointment_id
       WHERE a.patient_id = ?
       ORDER BY a.appointment_date DESC, a.start_time DESC`,
      [id]
    );

    res.json({
      success: true,
      data: {
        ...rows[0],
        appointments,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/patients
 * Create new patient
 */
const createPatient = async (req, res, next) => {
  try {
    const { full_name, phone, email, date_of_birth, gender, address, notes } = req.body;

    if (!full_name) {
      return res.status(400).json({
        success: false,
        message: 'Patient full name is required.',
      });
    }

    const [result] = await pool.execute(
      `INSERT INTO patients (full_name, phone, email, date_of_birth, gender, address, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        full_name,
        phone || null,
        email || null,
        date_of_birth || null,
        gender || null,
        address || null,
        notes || null,
      ]
    );

    const [newPatient] = await pool.execute(
      'SELECT * FROM patients WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      message: 'Patient created successfully.',
      data: newPatient[0],
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/patients/:id
 * Update patient
 */
const updatePatient = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { full_name, phone, email, date_of_birth, gender, address, notes } = req.body;

    const [existing] = await pool.execute(
      'SELECT * FROM patients WHERE id = ?',
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found.',
      });
    }

    await pool.execute(
      `UPDATE patients SET 
        full_name = ?, phone = ?, email = ?, date_of_birth = ?,
        gender = ?, address = ?, notes = ?
       WHERE id = ?`,
      [
        full_name || existing[0].full_name,
        phone !== undefined ? phone : existing[0].phone,
        email !== undefined ? email : existing[0].email,
        date_of_birth !== undefined ? date_of_birth : existing[0].date_of_birth,
        gender !== undefined ? gender : existing[0].gender,
        address !== undefined ? address : existing[0].address,
        notes !== undefined ? notes : existing[0].notes,
        id,
      ]
    );

    const [updated] = await pool.execute(
      'SELECT * FROM patients WHERE id = ?',
      [id]
    );

    res.json({
      success: true,
      message: 'Patient updated successfully.',
      data: updated[0],
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/patients/:id
 * Delete patient
 */
const deletePatient = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [existing] = await pool.execute(
      'SELECT * FROM patients WHERE id = ?',
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found.',
      });
    }

    await pool.execute('DELETE FROM patients WHERE id = ?', [id]);

    res.json({
      success: true,
      message: 'Patient deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllPatients,
  getPatientById,
  createPatient,
  updatePatient,
  deletePatient,
};
