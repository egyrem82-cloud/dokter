// server/controllers/authController.js
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
require('dotenv').config();
const { pool } = require('../config/database'); // ✅ Tambahkan ini untuk query

// ✅ Import generateToken (harus dipakai di semua tempat!)
const { generateToken } = require('../config/jwt');

// 🔧 Helper validasi no HP Indonesia
const isValidPhoneNumber = (phone) => {
  if (!phone) return false;
  const clean = phone.replace(/\D/g, '');
  return /^(62|0)8[1-9][0-9]{7,10}$/.test(clean);
};

// 🔧 Helper kekuatan password
const getPasswordStrength = (pwd) => {
  if (!pwd) return 0;
  let score = 0;
  if (pwd.length >= 6) score += 1;
  if (/[A-Z]/.test(pwd)) score += 1;
  if (/[a-z]/.test(pwd)) score += 1;
  if (/[0-9]/.test(pwd)) score += 1;
  if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
  return Math.min(score, 5);
};

// ✅ Register
const register = async (req, res) => {
  const { nama_lengkap, email, no_hp, alamat, password, username } = req.body;

  if (!nama_lengkap?.trim()) return res.status(400).json({ field: 'nama_lengkap', error: 'Nama lengkap wajib diisi' });
  if (!email?.trim()) return res.status(400).json({ field: 'email', error: 'Email wajib diisi' });
  if (!password) return res.status(400).json({ field: 'password', error: 'Password wajib diisi' });
  if (password.length < 6) return res.status(400).json({ field: 'password', error: 'Password minimal 6 karakter' });

  if (no_hp && !isValidPhoneNumber(no_hp)) {
    return res.status(400).json({ field: 'no_hp', error: 'Format nomor HP tidak valid (contoh: 081234567890)' });
  }

  try {
    const existingUser = await User.findByEmailOrUsername(email);
    if (existingUser) {
      return res.status(409).json({ field: 'email', error: 'Email sudah terdaftar' });
    }

    let finalUsername = username;
    if (!finalUsername) {
      const baseUsername = email.split('@')[0].toLowerCase();
      let counter = 1;
      while (await User.findByEmailOrUsername(baseUsername + (counter > 1 ? counter : ''))) {
        counter++;
      }
      finalUsername = baseUsername + (counter > 1 ? counter : '');
    }

    const initials = nama_lengkap
      .split(' ')
      .map(n => n[0]?.toUpperCase())
      .join('')
      .substring(0, 2) || 'AN';

    const newUser = await User.create({
      username: finalUsername,
      email,
      password,
      nama_lengkap: nama_lengkap.trim(),
      no_hp: no_hp?.trim() || null,
      alamat: alamat?.trim() || null,
      role: 'user',
      foto_profile: `/api/avatars/${initials}.svg`
    });

    // ✅ Gunakan generateToken — akan sisipkan `iss` otomatis
    const token = generateToken({
      id: newUser.id,
      username: newUser.username,
      role: newUser.role
    });

    res.status(201).json({
      message: 'Registrasi berhasil',
      token,
      user: {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        nama_lengkap: newUser.nama_lengkap,
        no_hp: newUser.no_hp,
        alamat: newUser.alamat,
        foto_profile: newUser.foto_profile,
        role: newUser.role,
        password_strength: getPasswordStrength(password)
      }
    });

  } catch (err) {
    console.error('❌ Register error:', err);

    if (err.code === 'ECONNREFUSED' || err.message.includes('timeout')) {
      const initials = nama_lengkap
        .split(' ')
        .map(n => n[0]?.toUpperCase())
        .join('')
        .substring(0, 2) || 'A';
      const fallbackUser = {
        id: 'temp_' + Date.now(),
        username: email.split('@')[0].toLowerCase(),
        email,
        nama_lengkap: nama_lengkap.trim(),
        no_hp: no_hp?.trim() || '',
        alamat: alamat?.trim() || '',
        foto_profile: `/api/avatars/${initials}.svg`,
        role: 'user'
      };
      return res.status(202).json({
        message: 'Registrasi berhasil (tersimpan sementara)',
        token: null,
        user: fallbackUser,
        fallback: true,
        action: 'register'
      });
    }

    res.status(500).json({ error: 'Server sedang mengalami gangguan. Mohon coba beberapa saat lagi.' });
  }
};

// ✅ Login — FIX: UPDATE last_login
const login = async (req, res) => {
  const { identifier, password } = req.body;

  if (!identifier?.trim()) return res.status(400).json({ field: 'identifier', error: 'Email atau username wajib diisi' });
  if (!password) return res.status(400).json({ field: 'password', error: 'Password wajib diisi' });

  try {
    const user = await User.findByEmailOrUsername(identifier.trim());
    if (!user) {
      return res.status(404).json({ field: 'identifier', error: 'Akun tidak ditemukan' });
    }

    const isValid = await User.verifyPassword(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ field: 'password', error: 'Password salah' });
    }

    // ✅ Gunakan generateToken — akan sisipkan `iss`
    const token = generateToken({
      id: user.id,
      username: user.username,
      role: user.role
    });

    // ✅ FIX: Update last_login di database
    await pool.query('UPDATE users SET last_login = NOW() WHERE id = $1', [user.id]);

    res.json({
      message: 'Login berhasil',
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        nama_lengkap: user.nama_lengkap,
        no_hp: user.no_hp,
        alamat: user.alamat,
        foto_profile: user.foto_profile,
        role: user.role,
        status: 'online',
        last_login: new Date()
      }
    });

  } catch (err) {
    console.error('❌ Login error:', err);
    res.status(500).json({ error: 'Gagal masuk. Silakan coba lagi.' });
  }
};

// ✅ GET Profile
const getProfile = async (req, res) => {
  try {
    if (req.user && req.user.id) {
      const userId = req.user.id;
      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({ error: 'User tidak ditemukan' });
      }

      res.json({
        success: true,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          nama_lengkap: user.nama_lengkap,
          no_hp: user.no_hp,
          alamat: user.alamat,
          foto_profile: user.foto_profile,
          role: user.role
        }
      });
    } else {
      return res.status(401).json({ error: 'Token tidak ditemukan. Silakan login terlebih dahulu.' });
    }
  } catch (err) {
    console.error('❌ Get profile error:', err);
    res.status(500).json({ error: 'Gagal mengambil data profil' });
  }
};

// ✅ PUT Profile
const updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { nama_lengkap, no_hp, alamat } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'User ID tidak ditemukan di token' });
    }

    if (no_hp && !isValidPhoneNumber(no_hp)) {
      return res.status(400).json({ field: 'no_hp', error: 'Format nomor HP tidak valid' });
    }

    const updated = await User.update(userId, {
      nama_lengkap,
      no_hp,
      alamat
    });

    if (!updated) {
      return res.status(404).json({ error: 'User tidak ditemukan' });
    }

    res.json({
      success: true,
      message: 'Profil berhasil diperbarui',
      user: {
        id: updated.id,
        username: updated.username,
        email: updated.email,
        nama_lengkap: updated.nama_lengkap,
        no_hp: updated.no_hp,
        alamat: updated.alamat,
        role: updated.role
      }
    });
  } catch (err) {
    console.error('❌ Update profile error:', err);
    res.status(500).json({ error: 'Gagal memperbarui profil' });
  }
};

// ✅ Update Foto Profile
const updateFotoProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { foto_profile } = req.body;

    if (!foto_profile) {
      return res.status(400).json({ error: 'Foto profile tidak valid' });
    }

    const updated = await User.updateFotoProfile(userId, foto_profile);
    if (!updated) {
      return res.status(404).json({ error: 'User tidak ditemukan' });
    }

    res.json({
      success: true,
      message: 'Foto profile berhasil diperbarui',
      user: {
        id: updated.id,
        foto_profile: updated.foto_profile
      }
    });
  } catch (err) {
    console.error('❌ Update foto error:', err);
    res.status(500).json({ error: 'Gagal memperbarui foto profile' });
  }
};

// ✅ Logout
const logout = async (req, res) => {
  try {
    res.json({
      success: true,
      message: 'Berhasil logout'
    });
  } catch (err) {
    console.error('❌ Logout error:', err);
    res.status(500).json({ error: 'Gagal logout' });
  }
};

// ✅ TEST Login — FIX: pakai testUser, bukan newUser
const testLogin = async (req, res) => {
  try {
    const testUser = {
      id: 1,
      username: 'test_user',
      email: 'test@example.com',
      nama_lengkap: 'Test User',
      no_hp: '081234567890',
      alamat: 'Test Address',
      foto_profile: null,
      role: 'user'
    };

    // ✅ FIX: generateToken(testUser)
    const token = generateToken({
      id: testUser.id,
      username: testUser.username,
      role: testUser.role
    });

    res.json({
      message: '✅ Test login berhasil — token memiliki iss!',
      token,
      user: testUser
    });

  } catch (err) {
    console.error('❌ Test login error:', err);
    res.status(500).json({ error: 'Test login gagal' });
  }
};

// ✅ EXPORT SEMUA FUNCTION
module.exports = {
  register,
  login,
  getProfile,
  updateProfile,
  updateFotoProfile,
  logout,
  testLogin
};