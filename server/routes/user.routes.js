const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const { pool } = require('../config/database');

// ✅ Ambil semua user (untuk admin dashboard)
router.get('/', authMiddleware, async (req, res) => {
  try {
    // Cek role admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    const result = await pool.query(`
      SELECT id, username, email, nama_lengkap, role, no_hp, alamat, created_at, updated_at
      FROM users
      WHERE deleted_at IS NULL
      ORDER BY created_at DESC
    `);
    
    res.json(result.rows);
  } catch (err) {
    console.error('Get users error:', err);
    res.status(500).json({ error: 'Gagal ambil data user' });
  }
});

// ✅ Hapus user (soft delete)
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    const { id } = req.params;
    await pool.query('UPDATE users SET deleted_at = NOW() WHERE id = $1', [id]);
    
    res.json({ message: 'User berhasil dihapus' });
  } catch (err) {
    console.error('Delete user error:', err);
    res.status(500).json({ error: 'Gagal hapus user' });
  }
});

module.exports = router;