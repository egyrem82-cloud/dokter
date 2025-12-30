// server/config/env.js
// 🔒 CONFIGURATION LOADER — JANGAN require('dotenv') DI SINI!
// dotenv.config() HARUS DIJALANKAN DI app.js (baris paling atas)

// ✅ VALIDASI WAJIB — pastikan env penting tersedia
if (!process.env.JWT_SECRET) {
  throw new Error('❌ JWT_SECRET wajib di-set di .env (minimal 32 karakter acak)');
}

if (!process.env.JWT_ISSUER) {
  throw new Error('❌ JWT_ISSUER wajib di-set di .env (contoh: dyraadoc-api)');
}

// 🔑 Parse API Keys (aman dari input jahat)
const GOOGLE_API_KEYS = (process.env.GOOGLE_API_KEYS || '')
  .split(',')
  .map(k => k.trim())
  .filter(k => 
    k.length > 30 && 
    k.startsWith('AIza') && 
    /^[A-Za-z0-9_-]+$/.test(k)
  );

// 🚨 Warning jika tidak ada API key valid
if (GOOGLE_API_KEYS.length === 0 && process.env.NODE_ENV !== 'test') {
  console.warn('⚠️ GOOGLE_API_KEYS tidak valid atau kosong — fitur AI akan fallback ke mock.');
}

// 🛠️ Ekspor semua config yang dibutuhkan
module.exports = {
  // 🔐 JWT
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_ISSUER: process.env.JWT_ISSUER,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  JWT_ALGORITHM: process.env.JWT_ALGORITHM || 'HS256',
  
  // 🌐 Server
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: process.env.PORT || 3000,
  
  // 🗃️ Database
  DB_HOST: process.env.DB_HOST || 'localhost',
  DB_PORT: parseInt(process.env.DB_PORT) || 5432,
  DB_NAME: process.env.DB_NAME || 'klinik_db',
  DB_USER: process.env.DB_USER || 'postgres',
  DB_PASSWORD: process.env.DB_PASSWORD || '',

  // ☁️ API Keys
  GOOGLE_API_KEYS,
  HF_API_KEY: process.env.HF_API_KEY, // opsional

  // 📁 Paths
  UPLOAD_DIR: process.env.UPLOAD_DIR || 'uploads'
};