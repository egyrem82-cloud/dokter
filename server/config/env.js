// server/config/env.js
// JANGAN require('dotenv') DI SINI!
if (!process.env.JWT_SECRET) {
  throw new Error('❌ JWT_SECRET wajib di-set di environment!');
}

const API_KEYS = (process.env.GOOGLE_API_KEYS || '')
  .split(',')
  .map(k => k.trim())
  .filter(k => k.length > 30 && k.startsWith('AIzaSy'));

const JWT_SECRET = process.env.JWT_SECRET;

module.exports = { API_KEYS, JWT_SECRET };