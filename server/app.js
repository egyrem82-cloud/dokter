// app.js — ✅ FULLY FIXED: CORS, Spasi, OPTIONS, Production Ready
const express = require('express');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// ✅ 1. CORS CUSTOM — HANDLE OPTIONS & ORIGIN DINAMIS (TANPA SPASI!)
app.use((req, res, next) => {
  // Daftar origin aman (dev)
  const allowedOrigins = process.env.NODE_ENV === 'production'
    ? [
        'https://dyraadoc.id',
        'https://www.dyraadoc.id'
      ]
    : [
        'http://localhost:5500',
        'http://127.0.0.1:5500'
      ];

  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }

  // Wajib untuk auth header
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');

  // ✅ HANDLE PREFLIGHT OPTIONS → 204 No Content
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  next();
});

// 📦 Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// 📁 Static files
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// 🧩 Middleware & Routes
const { chatLimiter } = require('./middleware/rateLimiter');
const authRoutes = require('./routes/auth.routes');
const doctorRoutes = require('./routes/doctor.routes');
const chatRoutes = require('./routes/chat.routes');

app.use('/api/auth', authRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/chat', chatLimiter, chatRoutes);

// 🧪 Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    env: process.env.NODE_ENV || 'development'
  });
});

// 📁 SPA fallback
app.get('*', (req, res) => {
  const filePath = path.join(__dirname, '..', 'public', 'index.html');
  res.sendFile(filePath, (err) => {
    if (err) {
      res.status(404).send('Halaman tidak ditemukan');
    }
  });
});

// ✅ Error handler lengkap
app.use((err, req, res, next) => {
  console.error('❌ Global error:', err.stack || err.message);

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ 
      error: 'Sesi Anda telah habis. Silakan login ulang.' 
    });
  }
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ 
      error: 'Token tidak valid.' 
    });
  }
  if (err.status === 429 || /quota|rate/.test(err.message)) {
    return res.status(429).json({ 
      error: 'Kuota penuh. Coba lagi dalam 1 menit.' 
    });
  }

  res.status(500).json({ 
    error: process.env.NODE_ENV === 'production' 
      ? 'Terjadi kesalahan internal' 
      : `Internal error: ${err.message}`
  });
});

// ✅ Startup handler
app.listen(PORT, '0.0.0.0', () => { // ← bind ke semua interface
  const url = `http://localhost:${PORT}`;
  console.log(`\n✅ Backend siap di: ${url}`);
  console.log(`🔐 Auth: POST ${url}/api/auth/login`);
  console.log(`💬 Chat: POST ${url}/api/chat/send`);
  console.log(`🏥 Health: GET ${url}/health`);
  
  // 🔍 Debug env
  const safeEnv = {
    DB_HOST: process.env.DB_HOST || 'unset',
    DB_NAME: process.env.DB_NAME || 'unset',
    DB_USER: process.env.DB_USER || 'unset',
    JWT_SECRET: process.env.JWT_SECRET ? '✅ SET' : '❌ UNSET',
    NODE_ENV: process.env.NODE_ENV || 'development',
    GEMINI_API_KEYS: process.env.GEMINI_API_KEYS ? '✅ SET' : '❌ UNSET'
  };
  console.table(safeEnv);
});