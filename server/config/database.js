// config/database.js
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL ||
    `postgresql://${process.env.DB_USER}:${process.env.DB_PASSWORD}@${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`,
  ssl: process.env.NODE_ENV === 'production' 
    ? { rejectUnauthorized: true }
    : false,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  // Prevent connection leaks
  maxUses: 7500,
});

// Healthy connection check
const testConnection = async () => {
  try {
    await pool.query('SELECT 1');
    console.log('✅ Database connection pool ready');
  } catch (err) {
    console.error('❌ Database connection failed:', err.message);
    process.exit(1);
  }
};

// Graceful shutdown - handled in app.js to prevent duplicate calls
// process.on('SIGINT', () => {
//   console.log('🛑 Shutting down database pool...');
//   pool.end().then(() => process.exit(0));
// });

// Export
module.exports = { pool, testConnection };