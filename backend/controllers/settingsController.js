// ============================================================
// BrightSmile Dental Clinic - Settings Controller
// ============================================================

const { pool } = require('../config/database');

/**
 * GET /api/settings
 * Get clinic settings
 */
const getSettings = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM clinic_settings ORDER BY id LIMIT 1'
    );

    if (rows.length === 0) {
      // Create default settings if none exist
      await pool.execute(
        `INSERT INTO clinic_settings (clinic_name, logo_url) VALUES (?, ?)`,
        [
          'BrightSmile Dental Clinic',
          'https://st3.depositphotos.com/7109552/14075/v/450/depositphotos_140755790-stock-illustration-dental-dentist-logo-design.jpg',
        ]
      );

      const [newSettings] = await pool.execute(
        'SELECT * FROM clinic_settings ORDER BY id LIMIT 1'
      );

      return res.json({
        success: true,
        data: newSettings[0],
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
 * PUT /api/settings
 * Update clinic settings
 */
const updateSettings = async (req, res, next) => {
  try {
    const { clinic_name, logo_url } = req.body;

    if (!clinic_name) {
      return res.status(400).json({
        success: false,
        message: 'Clinic name is required.',
      });
    }

    // Get existing settings
    const [existing] = await pool.execute(
      'SELECT * FROM clinic_settings ORDER BY id LIMIT 1'
    );

    if (existing.length === 0) {
      await pool.execute(
        'INSERT INTO clinic_settings (clinic_name, logo_url) VALUES (?, ?)',
        [clinic_name, logo_url || null]
      );
    } else {
      await pool.execute(
        'UPDATE clinic_settings SET clinic_name = ?, logo_url = ? WHERE id = ?',
        [clinic_name, logo_url !== undefined ? logo_url : existing[0].logo_url, existing[0].id]
      );
    }

    const [updated] = await pool.execute(
      'SELECT * FROM clinic_settings ORDER BY id LIMIT 1'
    );

    res.json({
      success: true,
      message: 'Settings updated successfully.',
      data: updated[0],
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getSettings, updateSettings };
