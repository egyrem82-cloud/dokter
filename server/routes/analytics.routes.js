// server/routes/analytics.routes.js
const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const { pool } = require('../config/database');

router.get('/daily-logins', authMiddleware, async (req, res) => {
  try {
    // Cek role admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    // Ambil jumlah login hari ini dari users
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const result = await pool.query(`
      SELECT COUNT(*) as count
      FROM users 
      WHERE DATE(last_login) = $1
    `, [today.toISOString().split('T')[0]]);

    res.json({ 
      success: true, 
      count: parseInt(result.rows[0].count) || 0 
    });

  } catch (err) {
    console.error('[Analytics] Error:', err);
    res.status(500).json({ success: false, error: 'Gagal ambil data analytics' });
  }
});

module.exports = router;