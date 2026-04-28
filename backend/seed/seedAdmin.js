// ============================================================
// BrightSmile Dental Clinic - Admin Seeder
// Run: node seed/seedAdmin.js
// ============================================================

const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');

const seedAdmin = async () => {
  try {
    const username = 'dr123';
    const password = '1234';

    const hashedPassword = await bcrypt.hash(password, 10);

    await pool.execute(
      `INSERT INTO admin_users (username, password_hash) 
       VALUES (?, ?) 
       ON DUPLICATE KEY UPDATE password_hash = ?`,
      [username, hashedPassword, hashedPassword]
    );

    console.log('✅ Admin user seeded successfully');
    console.log(`   Username: ${username}`);
    console.log(`   Password: ${password}`);
    console.log(`   Hash: ${hashedPassword}`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding admin:', error.message);
    process.exit(1);
  }
};

seedAdmin();
