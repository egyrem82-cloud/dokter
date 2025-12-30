// server/routes/doctor.routes.js - VERSI PERBAIKAN (Menggunakan JOIN users)

const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const { pool } = require('../config/database');

// ✅ Ambil semua dokter (untuk admin)
router.get('/', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    const result = await pool.query(`
      SELECT 
        u.id,
        u.nama_lengkap,
        u.email,
        u.no_hp,
        d.spesialisasi,
        d.sip,
        d.is_active,
        u.created_at,
        u.updated_at
      FROM users u
      LEFT JOIN doctors d ON u.id = d.id
      WHERE u.role = 'dokter'
      ORDER BY u.nama_lengkap
    `);
    
    res.json(result.rows);
  } catch (err) {
    console.error('Get doctors error:', err);
    res.status(500).json({ error: 'Gagal ambil data dokter' });
  }
});

// ✅ Ambil dokter by ID (untuk dokter sendiri)
router.get('/me', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'dokter') {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    const result = await pool.query(`
      SELECT 
        u.id,
        u.nama_lengkap,
        u.email,
        u.no_hp,
        d.spesialisasi,
        d.sip,
        d.is_active,
        u.created_at,
        u.updated_at
      FROM users u
      LEFT JOIN doctors d ON u.id = d.id
      WHERE u.id = $1
    `, [req.user.id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Dokter tidak ditemukan' });
    }
    
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Get doctor error:', err);
    res.status(500).json({ error: 'Gagal ambil data dokter' });
  }
});

// ✅ Ambil data dokter (untuk public view)
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(`
      SELECT 
        u.id,
        u.nama_lengkap,
        u.email,
        u.no_hp,
        d.spesialisasi,
        d.sip,
        d.is_active,
        u.created_at
      FROM users u
      LEFT JOIN doctors d ON u.id = d.id
      WHERE u.id = $1 AND u.role = 'dokter'
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Dokter tidak ditemukan' });
    }
    
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Get doctor by ID error:', err);
    res.status(500).json({ error: 'Gagal ambil data dokter' });
  }
});

// ✅ Tambah dokter (hanya admin)
router.post('/', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    const { nama_lengkap, email, spesialisasi, sip, password } = req.body;

    if (!nama_lengkap || !email || !spesialisasi || !password) {
      return res.status(400).json({ error: 'Nama, email, spesialisasi, dan password wajib diisi' });
    }

    // Buat user baru dengan role 'dokter'
    const userResult = await pool.query(`
      INSERT INTO users (username, email, password_hash, nama_lengkap, role, created_at)
      VALUES ($1, $2, $3, $4, 'dokter', NOW())
      RETURNING id, username, email, nama_lengkap, role, created_at
    `, [
      email.split('@')[0].toLowerCase(), // username
      email.trim(),
      await bcrypt.hash(password, 12), // hash password
      nama_lengkap.trim()
    ]);

    const userId = userResult.rows[0].id;

    // Buat entri di tabel doctors
    const doctorResult = await pool.query(`
      INSERT INTO doctors (id, spesialisasi, sip, created_at, updated_at, is_active)
      VALUES ($1, $2, $3, NOW(), NOW(), true)
      RETURNING id, spesialisasi, sip, created_at, updated_at, is_active
    `, [userId, spesialisasi, sip]);

    res.status(201).json({
      ...userResult.rows[0],
      ...doctorResult.rows[0]
    });
  } catch (err) {
    console.error('Add doctor error:', err);
    res.status(500).json({ error: 'Gagal tambah dokter' });
  }
});

// ✅ Hapus dokter (hanya admin)
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    const { id } = req.params;

    // Hapus dari tabel doctors dulu
    await pool.query('DELETE FROM doctors WHERE id = $1', [id]);
    // Lalu hapus dari tabel users
    await pool.query('DELETE FROM users WHERE id = $1 AND role = \'dokter\'', [id]);
    
    res.json({ message: 'Dokter berhasil dihapus' });
  } catch (err) {
    console.error('Delete doctor error:', err);
    res.status(500).json({ error: 'Gagal hapus dokter' });
  }
});

// ✅ Update status dokter (hanya admin)
router.put('/:id/status', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    const { id } = req.params;
    const { is_active } = req.body;

    if (typeof is_active !== 'boolean') {
      return res.status(400).json({ error: 'Status harus boolean' });
    }

    await pool.query('UPDATE doctors SET is_active = $1, updated_at = NOW() WHERE id = $2', [is_active, id]);
    
    res.json({ message: 'Status dokter berhasil diupdate' });
  } catch (err) {
    console.error('Update doctor status error:', err);
    res.status(500).json({ error: 'Gagal update status dokter' });
  }
});

// ✅ Update profile dokter (hanya dokter sendiri)
router.put('/me', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'dokter') {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    const { nama_lengkap, email, no_hp, spesialisasi, sip } = req.body;
    const updates = [];
    const values = [];
    let valueIndex = 1;

    // Update di tabel users
    if (nama_lengkap !== undefined) {
      updates.push(`nama_lengkap = $${valueIndex}`);
      values.push(nama_lengkap);
      valueIndex++;
    }
    if (email !== undefined) {
      updates.push(`email = $${valueIndex}`);
      values.push(email);
      valueIndex++;
    }
    if (no_hp !== undefined) {
      updates.push(`no_hp = $${valueIndex}`);
      values.push(no_hp);
      valueIndex++;
    }

    if (updates.length > 0) {
      const userQuery = `UPDATE users SET ${updates.join(', ')} WHERE id = $${valueIndex} RETURNING id, nama_lengkap, email, no_hp`;
      values.push(req.user.id);
      const userResult = await pool.query(userQuery, values);
      if (userResult.rows.length === 0) {
        return res.status(404).json({ error: 'Dokter tidak ditemukan' });
      }
      // Reset untuk update dokter
      updates.length = 0;
      values.length = 0;
      valueIndex = 1;
    }

    // Update di tabel doctors
    if (spesialisasi !== undefined) {
      updates.push(`spesialisasi = $${valueIndex}`);
      values.push(spesialisasi);
      valueIndex++;
    }
    if (sip !== undefined) {
      updates.push(`sip = $${valueIndex}`);
      values.push(sip);
      valueIndex++;
    }

    if (updates.length > 0) {
      updates.push('updated_at = NOW()');
      const doctorQuery = `UPDATE doctors SET ${updates.join(', ')} WHERE id = $${valueIndex} RETURNING id, spesialisasi, sip, updated_at`;
      values.push(req.user.id);
      const doctorResult = await pool.query(doctorQuery, values);
      if (doctorResult.rows.length === 0) {
        return res.status(404).json({ error: 'Dokter tidak ditemukan' });
      }
    }

    // Ambil data terbaru
    const finalResult = await pool.query(`
      SELECT 
        u.id,
        u.nama_lengkap,
        u.email,
        u.no_hp,
        d.spesialisasi,
        d.sip,
        d.is_active,
        u.created_at,
        u.updated_at
      FROM users u
      LEFT JOIN doctors d ON u.id = d.id
      WHERE u.id = $1
    `, [req.user.id]);

    res.json(finalResult.rows[0]);
  } catch (err) {
    console.error('Update doctor profile error:', err);
    res.status(500).json({ error: 'Gagal update profile dokter' });
  }
});
// server/routes/doctor.routes.js - TAMBAHKAN ROUTE INI DI BAWAH ROUTE LAINNYA

// ✅ Ambil semua dokter (untuk public view / tanpa auth)
router.get('/all', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        id, 
        name, 
        specialty, 
        sip, 
        is_active, 
        created_at,
        nama_lengkap,  -- Kolom dari screenshot
        spesialisasi   -- Kolom dari screenshot
      FROM doctors
      WHERE is_active = true  -- Hanya tampilkan dokter yang aktif
      ORDER BY nama_lengkap ASC
    `);
    
    res.json(result.rows);
  } catch (err) {
    console.error('Get all doctors error:', err);
    res.status(500).json({ error: 'Gagal ambil data dokter' });
  }
});
module.exports = router;