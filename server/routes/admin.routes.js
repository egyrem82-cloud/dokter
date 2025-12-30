// server/routes/admin.routes.js
const express = require('express');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');
const { pool } = require('../config/database');
const { authMiddleware } = require('../middleware/auth');
const router = express.Router();

// 🔧 Validasi admin secret key (opsional, buat keamanan ekstra)
const ADMIN_SECRET_KEY = process.env.ADMIN_SECRET_KEY;

// ✅ Register Admin — Hanya untuk development/internal
router.post('/admin', async (req, res) => {
  const { nama_lengkap, email, password, admin_secret_key } = req.body;

  // 🔧 Validasi admin secret key (opsional - aktifkan kalau mau)
  if (ADMIN_SECRET_KEY && admin_secret_key !== ADMIN_SECRET_KEY) {
    return res.status(403).json({ 
      success: false, 
      message: 'Admin secret key salah' 
    });
  }

  // Validasi input dengan error spesifik per field
  if (!nama_lengkap?.trim()) {
    return res.status(400).json({ 
      success: false, 
      field: 'nama_lengkap',
      message: 'Nama lengkap wajib diisi' 
    });
  }

  if (!email?.trim()) {
    return res.status(400).json({ 
      success: false, 
      field: 'email',
      message: 'Email wajib diisi' 
    });
  }

  if (!password) {
    return res.status(400).json({ 
      success: false, 
      field: 'password',
      message: 'Password wajib diisi' 
    });
  }

  // Validasi format email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    return res.status(400).json({ 
      success: false, 
      field: 'email',
      message: 'Format email tidak valid' 
    });
  }

  if (password.length < 8) {
    return res.status(400).json({ 
      success: false, 
      field: 'password',
      message: 'Password minimal 8 karakter' 
    });
  }

  try {
    // Cek email sudah terdaftar (case-insensitive)
    const checkEmail = await pool.query(
      'SELECT id, role FROM users WHERE LOWER(email) = LOWER($1)',
      [email.trim()]
    );

    if (checkEmail.rows.length > 0) {
      const existingUser = checkEmail.rows[0];
      if (existingUser.role === 'admin') {
        return res.status(409).json({ 
          success: false, 
          field: 'email',
          message: 'Akun admin sudah terdaftar' 
        });
      }
      return res.status(409).json({ 
        success: false, 
        field: 'email',
        message: 'Email sudah terdaftar sebagai user biasa' 
      });
    }

    // Hash password
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Insert admin (dengan username otomatis dari email)
    const username = email.split('@')[0].toLowerCase();
    
    const result = await pool.query(
      `INSERT INTO users 
       (username, email, password_hash, nama_lengkap, role, created_at) 
       VALUES ($1, $2, $3, $4, $5, NOW()) 
       RETURNING id, username, email, nama_lengkap, role, created_at`,
      [
        username, 
        email.trim(), 
        passwordHash, 
        nama_lengkap.trim(),
        'admin' // ✅ langsung jadi admin
      ]
    );

    // 🔧 Jangan kirim password hash ke frontend
    const { password_hash, ...adminData } = result.rows[0];

    res.status(201).json({ 
      success: true, 
      message: 'Akun admin berhasil dibuat',
      user: adminData
    });

  } catch (err) {
    console.error('[REGISTER ADMIN] FULL ERROR:', err);
    console.error('[REGISTER ADMIN] STACK:', err.stack);
    
    res.status(500).json({ 
      success: false, 
      message: 'Server error (cek console backend)' 
    });
  }
});

// ✅ Get All Admins (hanya admin bisa akses)
router.get('/admins', authMiddleware, async (req, res) => {
  try {
    // Cek apakah user adalah admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: 'Akses ditolak. Hanya admin yang bisa mengakses.' 
      });
    }

    const result = await pool.query(
      'SELECT id, username, email, nama_lengkap, created_at FROM users WHERE role = $1 ORDER BY created_at DESC',
      ['admin']
    );

    res.json({ 
      success: true, 
      admins: result.rows 
    });

  } catch (err) {
    console.error('[GET ADMINS] ERROR:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Gagal mengambil daftar admin' 
    });
  }
});

// ✅ Delete Admin (hanya super admin bisa delete admin lain)
router.delete('/admin/:id', authMiddleware, async (req, res) => {
  try {
    // Cek apakah user adalah admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: 'Akses ditolak. Hanya admin yang bisa mengakses.' 
      });
    }

    const adminId = req.params.id;
    
    // Jangan bisa delete diri sendiri
    if (adminId === req.user.id) {
      return res.status(400).json({ 
        success: false, 
        message: 'Tidak bisa menghapus akun sendiri' 
      });
    }

    const result = await pool.query(
      'DELETE FROM users WHERE id = $1 AND role = $2 RETURNING id',
      [adminId, 'admin']
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Admin tidak ditemukan' 
      });
    }

    res.json({ 
      success: true, 
      message: 'Admin berhasil dihapus' 
    });

  } catch (err) {
    console.error('[DELETE ADMIN] ERROR:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Gagal menghapus admin' 
    });
  }
});

module.exports = router;