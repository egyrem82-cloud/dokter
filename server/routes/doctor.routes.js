// routes/doctor.routes.js
const express = require('express');
const { getSchedule, getDoctorById } = require('../controllers/doctorController');
const router = express.Router();

/**
 * Middleware: validasi ID dokter (aman & ringan)
 */
function validateDoctorId(req, res, next) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      error: 'ID dokter harus berupa angka positif'
    });
  }
  req.validatedId = id;
  next();
}

/**
 * GET /api/doctors/schedule
 * Query:
 *   ?mode=active → hanya dokter aktif hari ini & sekarang
 *   ?mode=today  → semua dokter jadwal hari ini
 *   ?date=YYYY-MM-DD → custom date (future-proof)
 */
router.get('/schedule', getSchedule);

/**
 * GET /api/doctors/schedule/:id
 */
router.get('/schedule/:id', validateDoctorId, (req, res, next) => {
  req.params.id = req.validatedId; // inject validated ID
  getDoctorById(req, res, next);
});

// ✅ Global error handler (aman & ops-friendly)
router.use((err, req, res, next) => {
  const requestId = req.headers['x-request-id'] || Date.now().toString(36).slice(-6);
  const safePath = req.route?.path || req.path || 'unknown';
  
  console.error(`[DOCTOR][ERR][${requestId}] path=${safePath} err=${err.message}`);
  
  res.status(500).json({
    success: false,
    error: 'Gagal memproses permintaan dokter',
    // ✅ Tidak leak detail di production
    ...(process.env.NODE_ENV === 'development' && { message: err.message })
  });
});

module.exports = router;