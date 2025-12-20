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

module.exports = { chatLimiter };