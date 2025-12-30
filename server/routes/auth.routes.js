// server/routes/auth.routes.js
const express = require('express');
const { register, login, getProfile, updateProfile, testLogin } = require('../controllers/authController');
const { authMiddleware } = require('../middleware/auth');
const { pool } = require('../config/database');
const bcrypt = require('bcrypt');
const router = express.Router();

// ✅ Register user biasa
router.post('/register', register);

// ✅ Register dokter (hanya bisa dari admin)
router.post('/register/dokter', authMiddleware, async (req, res) => {
  const { nama_lengkap, email, spesialisasi, sip, password } = req.body;

  // Validasi
  if (!nama_lengkap?.trim()) return res.status(400).json({ field: 'nama_lengkap', error: 'Nama lengkap wajib diisi' });
  if (!email?.trim()) return res.status(400).json({ field: 'email', error: 'Email wajib diisi' });
  if (!spesialisasi) return res.status(400).json({ field: 'spesialisasi', error: 'Spesialisasi wajib dipilih' });
  if (!password) return res.status(400).json({ field: 'password', error: 'Password wajib diisi' });

  // Validasi format email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    return res.status(400).json({ field: 'email', error: 'Format email tidak valid' });
  }

  if (password.length < 6) {
    return res.status(400).json({ field: 'password', error: 'Password minimal 6 karakter' });
  }

  try {
    // Cek apakah user yang register adalah admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Akses ditolak. Hanya admin yang bisa mendaftarkan dokter.' });
    }

    // Cek email sudah terdaftar
    const checkEmail = await pool.query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [email.trim()]);
    if (checkEmail.rows.length > 0) {
      return res.status(409).json({ field: 'email', error: 'Email sudah terdaftar' });
    }

    // Hash password
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Insert user dokter
    const username = email.split('@')[0].toLowerCase();
    
    const userResult = await pool.query(
      `INSERT INTO users 
       (username, email, password_hash, nama_lengkap, role, created_at) 
       VALUES ($1, $2, $3, $4, $5, NOW()) 
       RETURNING id, username, email, nama_lengkap, role, created_at`,
      [
        username, 
        email.trim(), 
        passwordHash, 
        nama_lengkap.trim(),
        'dokter' // ✅ Role dokter
      ]
    );

    // Ambil user ID untuk insert ke tabel doctors
    const userId = userResult.rows[0].id;

    // Insert dokter ke tabel doctors (tanpa specify ID, biar auto-increment)
    await pool.query(
      `INSERT INTO doctors (name, specialty, sip, created_at, updated_at, is_active)
       VALUES ($1, $2, $3, NOW(), NOW(), true)`,
      [nama_lengkap.trim(), spesialisasi, sip]
    );

    res.status(201).json({ 
      success: true, 
      message: 'Akun dokter berhasil dibuat',
      user: userResult.rows[0]
    });

  } catch (err) {
    console.error('[REGISTER DOKTER] ERROR:', err);
    
    // Cek apakah error karena duplicate key di doctors
    if (err.code === '23505' && err.constraint === 'doctors_pkey') {
      return res.status(500).json({ error: 'ID dokter sudah digunakan. Hubungi admin untuk reset tabel.' });
    }
    
    res.status(500).json({ error: 'Server error: ' + err.message });
  }
});

// ✅ Login
router.post('/login', login);

// ✅ TEST endpoint
router.post('/test-login', testLogin);

// ✅ GET profile
router.get('/profile', (req, res, next) => {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    return authMiddleware(req, res, next);
  }
  next();
}, getProfile);

// ✅ PUT profile
router.put('/profile', authMiddleware, updateProfile);

module.exports = router;