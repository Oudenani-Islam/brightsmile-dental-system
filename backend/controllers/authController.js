// ============================================================
// BrightSmile Dental Clinic - Auth Controller
// ============================================================

const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');
const { generateToken, SESSION_EXPIRY } = require('../middleware/auth');

/**
 * POST /api/auth/login
 * Authenticate admin user and return JWT token
 */
const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username and password are required.',
      });
    }

    // Fetch admin user
    const [rows] = await pool.execute(
      'SELECT * FROM admin_users WHERE username = ?',
      [username]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials.',
      });
    }

    const user = rows[0];

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials.',
      });
    }

    // Generate token with 6 hour expiry
    const token = generateToken({
      id: user.id,
      username: user.username,
    });

    res.json({
      success: true,
      message: 'Login successful.',
      token,
      expiresIn: SESSION_EXPIRY,
      user: {
        id: user.id,
        username: user.username,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/verify
 * Verify token validity
 */
const verifyToken = async (req, res) => {
  res.json({
    success: true,
    message: 'Token is valid.',
    user: req.user,
  });
};

/**
 * POST /api/auth/change-password
 * Change admin password
 */
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current and new passwords are required.',
      });
    }

    if (newPassword.length < 4) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 4 characters.',
      });
    }

    const [rows] = await pool.execute(
      'SELECT * FROM admin_users WHERE id = ?',
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const user = rows[0];
    const isValid = await bcrypt.compare(currentPassword, user.password_hash);

    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await pool.execute(
      'UPDATE admin_users SET password_hash = ? WHERE id = ?',
      [hashedPassword, req.user.id]
    );

    res.json({
      success: true,
      message: 'Password changed successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { login, verifyToken, changePassword };
