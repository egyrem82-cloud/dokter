// server/models/User.js
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'dyraadoc-klinik',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgrest'   
});

class User {
  // Cari user berdasarkan email atau username
  static async findByEmailOrUsername(identifier) {
    const query = `
      SELECT id, username, email, password, nama_lengkap, no_hp, alamat, role, foto_profile
      FROM users 
      WHERE email = $1 OR username = $1
    `;
    const result = await pool.query(query, [identifier.toLowerCase()]);
    return result.rows[0] || null;
  }

  // Buat user baru
  static async create(userData) {
    const { username, email, password, nama_lengkap, no_hp, alamat, role } = userData;
    
    const query = `
      INSERT INTO users (username, email, password, nama_lengkap, no_hp, alamat, role)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id, username, email, nama_lengkap, no_hp, alamat, role, created_at
    `;
    
    const result = await pool.query(query, [
      username, email.toLowerCase(), password, nama_lengkap, no_hp, alamat, role || 'user'
    ]);
    
    return result.rows[0];
  }

  // Cari user berdasarkan ID
  static async findById(id) {
    const query = `
      SELECT id, username, email, nama_lengkap, no_hp, alamat, role, foto_profile, created_at
      FROM users 
      WHERE id = $1
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
  }

  // Update foto profile
  static async updateProfile(id, profileData) {
    const { foto_profile } = profileData;
    const query = `
      UPDATE users 
      SET foto_profile = $1, updated_at = NOW()
      WHERE id = $2
      RETURNING id, username, foto_profile
    `;
    const result = await pool.query(query, [foto_profile, id]);
    return result.rows[0];
  }

  // Update data user
  static async update(id, userData) {
    const { nama_lengkap, no_hp, alamat } = userData;
    const query = `
      UPDATE users 
      SET nama_lengkap = $1, no_hp = $2, alamat = $3, updated_at = NOW()
      WHERE id = $4
      RETURNING id, username, email, nama_lengkap, no_hp, alamat, role
    `;
    const result = await pool.query(query, [nama_lengkap, no_hp, alamat, id]);
    return result.rows[0];
  }
}

module.exports = User;