// server/middleware/auth.js
const jwt = require('jsonwebtoken');
require('dotenv').config();

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  // ✅ Cek JWT_SECRET dulu
  if (!process.env.JWT_SECRET) {
    console.error('❌ JWT_SECRET tidak ditemukan di .env');
    return res.status(500).json({ error: 'Server configuration error' });
  }

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token tidak ditemukan atau format salah' });
  }

  const token = authHeader.split(' ')[1];

  try {
    // ✅ FIX: Tambahin options untuk algorithm
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'], // ✅ HARUS PAKAI INI!
      issuer: process.env.JWT_ISSUER || 'dyraadoc-api'
    });
    
    req.user = decoded;
    next();
  } catch (err) {
    console.error('❌ Auth error:', err.message); // ✅ Log error
    
    // ✅ FIX: Handle error dengan spesifik
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Sesi habis. Silakan login ulang.' });
    }
    if (err.name === 'JsonWebTokenError') {
      if (err.message.includes('invalid algorithm')) {
        return res.status(401).json({ error: 'Token tidak valid (algoritma salah). Hubungi admin.' });
      }
      return res.status(401).json({ error: `Token tidak valid: ${err.message}` });
    }
    if (err.name === 'NotBeforeError') {
      return res.status(401).json({ error: 'Token belum aktif.' });
    }
    
    return res.status(401).json({ error: 'Token tidak valid.' });
  }
};

module.exports = { authMiddleware };