// ============================================================
// BrightSmile Dental Clinic - Service Controller
// ============================================================

const { pool } = require('../config/database');

/**
 * GET /api/services
 * Get all services
 */
const getAllServices = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM services ORDER BY name ASC'
    );

    res.json({
      success: true,
      data: rows,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/services/:id
 * Get single service
 */
const getServiceById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.execute(
      'SELECT * FROM services WHERE id = ?',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Service not found.',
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
 * POST /api/services
 * Create new service
 */
const createService = async (req, res, next) => {
  try {
    const { name, price, default_duration, description } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Service name is required.',
      });
    }

    if (!price || parseFloat(price) < 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid service price is required.',
      });
    }

    if (!default_duration || parseInt(default_duration) < 15) {
      return res.status(400).json({
        success: false,
        message: 'Valid duration (minimum 15 minutes) is required.',
      });
    }

    const [result] = await pool.execute(
      `INSERT INTO services (name, price, default_duration, description)
       VALUES (?, ?, ?, ?)`,
      [name, parseFloat(price), parseInt(default_duration), description || null]
    );

    const [newService] = await pool.execute(
      'SELECT * FROM services WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      message: 'Service created successfully.',
      data: newService[0],
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/services/:id
 * Update service
 */
const updateService = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, price, default_duration, description, is_active } = req.body;

    const [existing] = await pool.execute(
      'SELECT * FROM services WHERE id = ?',
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Service not found.',
      });
    }

    await pool.execute(
      `UPDATE services SET 
        name = ?, price = ?, default_duration = ?, description = ?, is_active = ?
       WHERE id = ?`,
      [
        name || existing[0].name,
        price !== undefined ? parseFloat(price) : existing[0].price,
        default_duration !== undefined ? parseInt(default_duration) : existing[0].default_duration,
        description !== undefined ? description : existing[0].description,
        is_active !== undefined ? is_active : existing[0].is_active,
        id,
      ]
    );

    const [updated] = await pool.execute(
      'SELECT * FROM services WHERE id = ?',
      [id]
    );

    res.json({
      success: true,
      message: 'Service updated successfully.',
      data: updated[0],
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/services/:id
 * Delete service
 */
const deleteService = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [existing] = await pool.execute(
      'SELECT * FROM services WHERE id = ?',
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Service not found.',
      });
    }

    // Check if service is used in future appointments
    const [futureAppts] = await pool.execute(
      `SELECT COUNT(*) as count FROM appointments 
       WHERE service_id = ? AND appointment_date >= CURDATE() AND status = 'Scheduled'`,
      [id]
    );

    if (futureAppts[0].count > 0) {
      return res.status(409).json({
        success: false,
        message: `Cannot delete service. It has ${futureAppts[0].count} upcoming appointment(s).`,
      });
    }

    await pool.execute('DELETE FROM services WHERE id = ?', [id]);

    res.json({
      success: true,
      message: 'Service deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
};
