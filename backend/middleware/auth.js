// ============================================================
// BrightSmile Dental Clinic - Authentication Middleware
// ============================================================

const jwt = require('jsonwebtoken');
require('dotenv').config();

const SESSION_EXPIRY = 6 * 60 * 60; // 6 hours in seconds
const JWT_SECRET = process.env.JWT_SECRET || 'brightsmile_default_secret_change_in_production';

/**
 * Middleware to authenticate JWT tokens
 * Session expiration: exactly 6 hours
 */
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. No token provided.',
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET, {
      maxAge: SESSION_EXPIRY,
    });

    req.user = decoded;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Session expired. Please login again.',
        expired: true,
      });
    }

    return res.status(403).json({
      success: false,
      message: 'Invalid token.',
    });
  }
};

/**
 * Generate JWT token with 6-hour expiry
 */
const generateToken = (payload) => {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: SESSION_EXPIRY,
  });
};

module.exports = { authenticateToken, generateToken, SESSION_EXPIRY };
