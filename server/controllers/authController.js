// server/controllers/authController.js
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User'); // ✅ Import model
require('dotenv').config();

// Register
exports.register = async (req, res) => {
  const { nama_lengkap, email, no_hp, alamat, password } = req.body;

  if (!nama_lengkap || !email || !password) {
    return res.status(400).json({ error: 'Nama, email, dan password wajib diisi' });
  }

  try {
    // Cek apakah email sudah ada
    const existingUser = await User.findByEmailOrUsername(email);
    if (existingUser) {
      return res.status(409).json({ error: 'Email sudah terdaftar' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Generate username dari email
    let username = email.split('@')[0].toLowerCase();
    let counter = 1;
    while (await User.findByEmailOrUsername(username)) {
      username = email.split('@')[0].toLowerCase() + counter;
      counter++;
    }

    // Simpan ke database
    const newUser = await User.create({
      username,
      email,
      password: hashedPassword,
      nama_lengkap,
      no_hp: no_hp || '',
      alamat: alamat || '',
      role: 'user'
    });

    // Generate JWT
    const token = jwt.sign(
      { id: newUser.id, username: newUser.username, role: newUser.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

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
        role: newUser.role
      }
    });

  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Login
exports.login = async (req, res) => {
  const { identifier, password } = req.body;

  if (!identifier || !password) {
    return res.status(400).json({ error: 'Email/username dan password wajib' });
  }

  try {
    const user = await User.findByEmailOrUsername(identifier);
    if (!user) {
      return res.status(404).json({ error: 'Akun tidak ditemukan' });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ error: 'Password salah' });
    }

    // Generate JWT
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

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
        role: user.role
      }
    });

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};