// config/db.js
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Test koneksi
pool.on('connect', () => {
  console.log('✅ Terhubung ke PostgreSQL');
});

pool.on('error', (err) => {
  console.error('❌ Error koneksi DB:', err.stack);
  process.exit(-1);
});

module.exports = pool;