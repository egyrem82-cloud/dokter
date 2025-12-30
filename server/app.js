// app.js — ✅ FINAL: Secure, Production-Ready, Klinik Asy-Syifa Husada
const express = require('express');
const path = require('path');
const fs = require('fs').promises;
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// ✅ 1. DATABASE CONNECTION (Reused from config)
const { pool } = require('./config/database'); // ← Standardize here

// ✅ 2. CORS — FIXED TRAILING SPACES + VARY HEADER
app.use((req, res, next) => {
  const allowedOrigins = process.env.NODE_ENV === 'production'
    ? [
        'https://dyraadoc.id',        // ✅ FIXED: no spaces
        'https://www.dyraadoc.id'     // ✅ FIXED: no spaces
      ]
    : [
        'http://localhost:3000',      // ✅ Development server
        'http://localhost:5500',      // ✅ Live server
        'http://127.0.0.1:5500',
        'http://127.0.0.1:3000'
      ];

  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin'); // ✅ Essential for CDN caching
  }

  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  next();
});

// ✅ 3. SECURITY MIDDLEWARE
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ✅ 4. STATIC FILE SERVING
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const UPLOAD_DIR = path.join(__dirname, '..', 'public', 'uploads');

// Serve public HTML/CSS/JS files
app.use(express.static(PUBLIC_DIR, {
  maxAge: '1d',
  etag: true,
  setHeaders: (res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
  }
}));

// Serve uploads with extra security
app.use('/uploads', express.static(UPLOAD_DIR, {
  maxAge: '1d',
  etag: true,
  redirect: false,
  fallthrough: false,
  setHeaders: (res) => {
    // 🔒 Security headers for uploads
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
  }
}));

// ✅ 5. DB INJECTION (Centralized)
app.use((req, res, next) => {
  req.db = pool;
  next();
});

// ✅ 6. ROUTES
const uploadRoutes = require('./routes/upload.routes');
const authRoutes = require('./routes/auth.routes');
const doctorRoutes = require('./routes/doctor.routes');
const chatRoutes = require('./routes/chat.routes');
const adminRoutes = require('./routes/admin.routes'); // ✅ FIX: tambahin .routes
const antreanRoutes = require('./routes/antrean.routes');
const userRoutes = require('./routes/user.routes');
const settingRoutes = require('./routes/setting.routes');
const jadwalRoutes = require('./routes/jadwal.routes');
const env = require('./config/env');
const analyticsRoutes = require('./routes/analytics.routes');
const pasienRoutes = require('./routes/pasien.routes');

app.use('/api/upload', uploadRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/antrean', antreanRoutes);
app.use('/api/register', adminRoutes); 
app.use('/api/users', userRoutes); // ✅ Ini bakal handle /api/register/admin
app.use('/api/settings', settingRoutes);
app.use('/api/dokter', jadwalRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/pasien', pasienRoutes);

// ✅ 7. HEALTH CHECK (Enhanced)
app.get('/health', async (req, res) => {
  try {
    // DB connectivity
    const dbResult = await pool.query('SELECT 1');
    
    // Disk write test
    const testFile = path.join(UPLOAD_DIR, '.healthcheck');
    await fs.writeFile(testFile, 'ok');
    await fs.unlink(testFile);
    
    res.json({
      status: 'OK',
      timestamp: new Date().toISOString(),
      env: process.env.NODE_ENV || 'development',
      db: 'connected',
      uploads: 'writable',
      version: '1.0.0',
      clinic: 'Klinik Asy-Syifa Husada'
    });
  } catch (err) {
    console.error('🚑 Health check failed:', err.message);
    res.status(500).json({
      error: 'Service degraded',
      component: err.message.includes('disk') ? 'uploads' : 'database',
      details: process.env.NODE_ENV === 'production' ? 'Internal error' : err.message
    });
  }
});

// ✅ 8. SPA FALLBACK
app.get('*', (req, res) => {
  const filePath = path.join(__dirname, '..', 'public', 'index.html');
  res.sendFile(filePath, (err) => {
    if (err) res.status(404).send('Halaman tidak ditemukan');
  });
});

// ✅ 9. GLOBAL ERROR HANDLER
app.use((err, req, res, next) => {
  console.error('❌ [ERROR]', err.stack || err.message);

  // Known error types
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ error: 'Sesi Anda telah habis. Silakan login ulang.' });
  }
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ error: 'Token tidak valid.' });
  }
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'File terlalu besar (maks. 5 MB).' });
  }
  if (err.status === 429) {
    return res.status(429).json({ error: 'Kuota penuh. Coba lagi dalam 1 menit.' });
  }

  // Generic 500
  res.status(500).json({
    error: 'Terjadi kesalahan pada server.',
    // Don't leak stack traces in production
    ...(process.env.NODE_ENV !== 'production' && { debug: err.message })
  });
});

// ✅ 10. STARTUP & SHUTDOWN
const startup = async () => {
  try {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    console.log(`📁 Upload directory ready: ${UPLOAD_DIR}`);
  } catch (err) {
    console.error('❌ Failed to initialize uploads:', err.message);
    process.exit(1);
  }

  const server = app.listen(PORT, '127.0.0.1', () => {
    console.log(`\n✅ Backend Klinik Asy-Syifa Husada ready at http://127.0.0.1:${PORT}`);
    console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
  });

  server.on('error', (err) => {
    console.error('❌ Server error:', err.code, err.message);
    process.exit(1);
  });

  server.on('listening', () => {
    console.log('[DEBUG] Server is actually listening on port', PORT);
  });

  // Graceful shutdown (disabled in development to prevent startup issues)
  // Just exit immediately on SIGINT/SIGTERM in dev mode
  if (process.env.NODE_ENV === 'production') {
    process.once('SIGINT', () => {
      console.log('\n🛑 Shutting down...');
      server.close(() => {
        pool.end().then(() => process.exit(0));
      });
    });
  }
};

startup().catch(err => {
  console.error('❌ Startup failed:', err.message);
  process.exit(1);
});
console.log('✅ ENV loaded:', {
  DB_NAME: env.DB_NAME,
  JWT_ISSUER: env.JWT_ISSUER,
  API_KEYS: env.GOOGLE_API_KEYS.length
});