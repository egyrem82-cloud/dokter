// server/models/User.js
const bcrypt = require('bcrypt');
const { pool } = require('../config/database');
require('dotenv').config();

class User {
  // Cari user by email atau username
  static async findByEmailOrUsername(identifier) {
    const query = `
      SELECT id, email, password_hash, nama_lengkap, role, created_at, alamat, no_hp, foto_profile, updated_at
      FROM users 
      WHERE (LOWER(email) = $1 OR LOWER(username) = $1)
        AND deleted_at IS NULL
    `;
    const result = await pool.query(query, [identifier.toLowerCase()]);
    return result.rows[0] || null;
  }

  // Buat user baru
  static async create(userData) {
    const { username, email, password, nama_lengkap, no_hp, alamat, role } = userData;

    // Validasi
    if (!email || !email.includes('@')) throw new Error('Email tidak valid');
    if (!password || password.length < 6) throw new Error('Password minimal 6 karakter');
    if (!nama_lengkap || nama_lengkap.length < 2) throw new Error('Nama lengkap minimal 2 karakter');

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Cek duplikat email
    const existing = await this.findByEmailOrUsername(email);
    if (existing) {
      throw new Error('Email sudah terdaftar');
    }

    // Generate username otomatis (kalau tidak disediakan)
    let finalUsername = username;
    if (!finalUsername) {
      const baseUsername = email.split('@')[0].toLowerCase();
      let counter = 1;
      while (await this.findByEmailOrUsername(baseUsername + (counter > 1 ? counter : ''))) {
        counter++;
      }
      finalUsername = baseUsername + (counter > 1 ? counter : '');
    }

    // Generate inisial untuk avatar
    const initials = nama_lengkap
      .split(' ')
      .map(n => n[0]?.toUpperCase())
      .join('')
      .substring(0, 2) || 'AN';

    // ✅ FIX: Avatar default - ganti ke path yang benar (tanpa /api/)
    const fotoProfile = `/uploads/avatars/${initials}.svg`;

    // Insert user
    const query = `
      INSERT INTO users (username, email, password_hash, nama_lengkap, no_hp, alamat, role, foto_profile)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, username, email, nama_lengkap, role, created_at, alamat, no_hp, foto_profile
    `;
    const result = await pool.query(query, [
      finalUsername,
      email.toLowerCase(),
      passwordHash,
      nama_lengkap,
      no_hp || null,
      alamat || 'Alamat tidak diketahui',
      role || 'user',
      fotoProfile // ✅ Path avatar yang benar
    ]);
    return result.rows[0];
  }

  // Cari user by ID
  static async findById(id) {
    const query = `
      SELECT id, username, email, nama_lengkap, role, created_at, alamat, no_hp, foto_profile, updated_at
      FROM users 
      WHERE id = $1 AND deleted_at IS NULL
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
  }

  // Update foto profile
  static async updateFotoProfile(id, fotoUrl) {
    if (!fotoUrl) throw new Error('URL foto tidak valid');
    const query = `
      UPDATE users 
      SET foto_profile = $1, updated_at = NOW()
      WHERE id = $2 AND deleted_at IS NULL
      RETURNING id, username, email, nama_lengkap, foto_profile
    `;
    const result = await pool.query(query, [fotoUrl, id]);
    return result.rows[0] || null;
  }

  // Update data user
  static async update(id, userData) {
    const { nama_lengkap, no_hp, alamat } = userData;
    const fields = [];
    const values = [id];
    let i = 2;

    if (nama_lengkap !== undefined) {
      fields.push(`nama_lengkap = $${i++}`);
      values.push(nama_lengkap);
    }
    if (no_hp !== undefined) {
      fields.push(`no_hp = $${i++}`);
      values.push(no_hp);
    }
    if (alamat !== undefined) {
      fields.push(`alamat = $${i++}`);
      values.push(alamat);
    }
    
    if (fields.length === 0) {
      return this.findById(id);
    }

    fields.push('updated_at = NOW()');

    const query = `
      UPDATE users 
      SET ${fields.join(', ')}
      WHERE id = $1 AND deleted_at IS NULL
      RETURNING id, username, email, nama_lengkap, alamat, no_hp, role, updated_at
    `;
    const result = await pool.query(query, values);
    return result.rows[0] || null;
  }

  // Verifikasi password
  static async verifyPassword(inputPassword, storedHash) {
    return await bcrypt.compare(inputPassword, storedHash);
  }

  // Soft delete user
  static async softDelete(id) {
    const query = `
      UPDATE users 
      SET deleted_at = NOW()
      WHERE id = $1 AND deleted_at IS NULL
    `;
    await pool.query(query, [id]);
  }
}

module.exports = User;