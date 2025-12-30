// server/middleware/rateLimiter.js
const rateLimit = require('express-rate-limit');

// ✅ Sesuai real-world medis: 15 request/IP/jam (bukan per menit!)
const chatLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 jam
  max: 15, // 15 request/IP/jam → cukup untuk konsultasi
  message: { 
    error: '⚠️ Terlalu banyak percobaan. Silakan coba lagi dalam 1 jam, atau hubungi klinik langsung.' 
  },
  standardHeaders: true,
  legacyHeaders: false,
  // ✅ Skip untuk user terautentikasi (prioritaskan pasien login)
  skip: (req) => !!req.user, // jika req.user ada (sudah auth), lewati limit
});

// ✅ Lighter limiter untuk read-only endpoints (history, fetch, dll)
// 60 requests/hour = 1 per menit (lebih permissive untuk reading data)
const readLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 jam
  max: 60, // 60 requests/hour
  message: {
    error: '⚠️ Terlalu banyak permintaan data. Silakan coba lagi dalam beberapa menit.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => !!req.user, // Authenticated users bypass
});

module.exports = { chatLimiter, readLimiter };