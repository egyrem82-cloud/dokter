// server/routes/setting.routes.js
const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const { pool } = require('../config/database');

// ✅ Ambil pengaturan sistem
router.get('/', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    const result = await pool.query(`
      SELECT 
        id, 
        nama_klinik, 
        alamat, 
        telepon, 
        email, 
        maintenance_mode, 
        max_antrean, 
        durasi_konsultasi,
        created_at,
        updated_at
      FROM system_settings
      ORDER BY id ASC
      LIMIT 1
    `);
    
    const settings = result.rows[0] || {};
    
    res.json(settings);
  } catch (err) {
    console.error('Get settings error:', err);
    res.status(500).json({ error: 'Gagal ambil pengaturan' });
  }
});

// ✅ Update pengaturan sistem
router.put('/', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    const settings = req.body;
    
    // Cek apakah sudah ada setting
    const existing = await pool.query('SELECT id FROM system_settings ORDER BY id ASC LIMIT 1');
    
    if (existing.rows.length > 0) {
      // Update existing record
      await pool.query(`
        UPDATE system_settings 
        SET 
          nama_klinik = $1, 
          alamat = $2, 
          telepon = $3, 
          email = $4, 
          maintenance_mode = $5, 
          max_antrean = $6, 
          durasi_konsultasi = $7, 
          updated_at = NOW()
        WHERE id = (SELECT id FROM system_settings ORDER BY id ASC LIMIT 1)
      `, [
        settings.nama_klinik,
        settings.alamat,
        settings.telepon,
        settings.email,
        settings.maintenance_mode,
        settings.max_antrean,
        settings.durasi_konsultasi
      ]);
    } else {
      // Insert new record
      await pool.query(`
        INSERT INTO system_settings (nama_klinik, alamat, telepon, email, maintenance_mode, max_antrean, durasi_konsultasi)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [
        settings.nama_klinik,
        settings.alamat,
        settings.telepon,
        settings.email,
        settings.maintenance_mode,
        settings.max_antrean,
        settings.durasi_konsultasi
      ]);
    }
    
    res.json({ message: 'Pengaturan berhasil disimpan' });
  } catch (err) {
    console.error('Update settings error:', err);
    res.status(500).json({ error: 'Gagal update pengaturan' });
  }
});

module.exports = router;