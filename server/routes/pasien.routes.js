// server/routes/pasien.routes.js
const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const { pool } = require('../config/database');

// ✅ Ambil pasien untuk dokter tertentu
router.get('/dokter/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const dokterId = parseInt(id);
    
    if (isNaN(dokterId) || dokterId <= 0) {
      return res.status(400).json({ error: 'ID dokter tidak valid' });
    }

    if (req.user.role !== 'dokter' || req.user.id !== dokterId) {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    // ✅ Ambil pasien yang pernah chat/konsultasi dengan dokter ini
    const result = await pool.query(`
      SELECT DISTINCT 
        u.id AS user_id,
        u.nama_lengkap,
        u.email,
        u.no_hp,
        MAX(cs.created_at) AS terakhir_konsultasi
      FROM users u
      INNER JOIN chat_sessions cs ON u.id = cs.user_id
      WHERE cs.dokter_id = $1
      GROUP BY u.id, u.nama_lengkap, u.email, u.no_hp
      ORDER BY terakhir_konsultasi DESC
    `, [dokterId]);
    
    res.json(result.rows);
  } catch (err) {
    console.error('Get pasien dokter error:', err);
    res.status(500).json({ error: 'Gagal ambil data pasien' });
  }
});

module.exports = router;