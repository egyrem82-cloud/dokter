const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const { pool } = require('../config/database');

// ✅ Ambil jadwal dokter
router.get('/jadwal/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Cek apakah user adalah dokter dan id sesuai
    if (req.user.role !== 'dokter' || req.user.id !== parseInt(id)) {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    const result = await pool.query(`
      SELECT id, hari, jam_mulai, jam_selesai, status, created_at, updated_at
      FROM jadwal
      WHERE dokter_id = $1
      ORDER BY created_at DESC
    `, [id]);
    
    res.json(result.rows);
  } catch (err) {
    console.error('Get jadwal error:', err);
    res.status(500).json({ error: 'Gagal ambil data jadwal' });
  }
});

// ✅ Tambah jadwal dokter
router.post('/jadwal', authMiddleware, async (req, res) => {
  try {
    const { hari, jam_mulai, jam_selesai, status } = req.body;
    
    // Cek apakah user adalah dokter
    if (req.user.role !== 'dokter') {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    if (!hari || !jam_mulai || !jam_selesai) {
      return res.status(400).json({ error: 'Hari, jam mulai, dan jam selesai wajib diisi' });
    }

    if (jam_mulai >= jam_selesai) {
      return res.status(400).json({ error: 'Jam selesai harus lebih besar dari jam mulai' });
    }

    const result = await pool.query(`
      INSERT INTO jadwal (dokter_id, hari, jam_mulai, jam_selesai, status, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
      RETURNING id, hari, jam_mulai, jam_selesai, status, created_at
    `, [req.user.id, hari, jam_mulai, jam_selesai, status || 'buka']);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Add jadwal error:', err);
    res.status(500).json({ error: 'Gagal tambah jadwal' });
  }
});

// ✅ Update jadwal dokter
router.put('/jadwal/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { hari, jam_mulai, jam_selesai, status } = req.body;
    
    if (req.user.role !== 'dokter') {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    // Cek apakah jadwal milik dokter ini
    const check = await pool.query('SELECT dokter_id FROM jadwal WHERE id = $1', [id]);
    if (check.rows.length === 0 || check.rows[0].dokter_id !== req.user.id) {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    const updates = [];
    const values = [];
    let valueIndex = 1;

    if (hari !== undefined) {
      updates.push(`hari = $${valueIndex}`);
      values.push(hari);
      valueIndex++;
    }
    if (jam_mulai !== undefined) {
      updates.push(`jam_mulai = $${valueIndex}`);
      values.push(jam_mulai);
      valueIndex++;
    }
    if (jam_selesai !== undefined) {
      updates.push(`jam_selesai = $${valueIndex}`);
      values.push(jam_selesai);
      valueIndex++;
    }
    if (status !== undefined) {
      updates.push(`status = $${valueIndex}`);
      values.push(status);
      valueIndex++;
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'Tidak ada data yang diupdate' });
    }

    values.push(id); // WHERE id = $N
    updates.push('updated_at = NOW()');

    const query = `UPDATE jadwal SET ${updates.join(', ')} WHERE id = $${valueIndex} RETURNING id, hari, jam_mulai, jam_selesai, status, updated_at`;
    
    const result = await pool.query(query, values);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Jadwal tidak ditemukan' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Update jadwal error:', err);
    res.status(500).json({ error: 'Gagal update jadwal' });
  }
});

// ✅ Hapus jadwal dokter
router.delete('/jadwal/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    
    if (req.user.role !== 'dokter') {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    // Cek apakah jadwal milik dokter ini
    const check = await pool.query('SELECT dokter_id FROM jadwal WHERE id = $1', [id]);
    if (check.rows.length === 0 || check.rows[0].dokter_id !== req.user.id) {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    await pool.query('DELETE FROM jadwal WHERE id = $1', [id]);
    
    res.json({ message: 'Jadwal berhasil dihapus' });
  } catch (err) {
    console.error('Delete jadwal error:', err);
    res.status(500).json({ error: 'Gagal hapus jadwal' });
  }
});

module.exports = router;