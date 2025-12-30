// server/routes/upload.routes.js
const express = require('express');
const { upload, handleMulterError } = require('../config/upload');
const { authMiddleware } = require('../middleware/auth');
const fs = require('fs').promises;
const router = express.Router();

router.post('/avatar', authMiddleware, upload, handleMulterError, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'File tidak ditemukan' });
    }

    // ✅ Ambil user ID dari JWT token (bukan dari body)
    const userId = req.user.id;
    
    // ✅ Log untuk debugging
    console.log('File uploaded:', req.file.filename);
    console.log('User ID from token:', userId);

    if (!userId || isNaN(userId) || userId <= 0) {
      await cleanupFile(req.file.path);
      return res.status(400).json({ success: false, error: 'User ID tidak valid dari token' });
    }

    const url = `uploads/${req.file.filename}`;
    console.log('Updating DB for user ID:', userId, 'with URL:', url);

    // ✅ Update foto di database
    const result = await req.db.query(
      'UPDATE users SET foto_profile = $1, updated_at = NOW() WHERE id = $2 RETURNING id',
      [url, userId]
    );

    console.log('DB Update result:', result.rowCount); // ← ini penting

    if (result.rowCount === 0) {
      console.log('❌ User tidak ditemukan di DB untuk ID:', userId);
      await cleanupFile(req.file.path);
      return res.status(404).json({ success: false, error: 'User tidak ditemukan' });
    }

    console.log('✅ Avatar updated successfully for user ID:', userId);
    res.json({ success: true, url });

  } catch (err) {
    console.error('❌ Upload error:', err.message || err);
    if (req.file?.path) await cleanupFile(req.file.path);
    res.status(500).json({ success: false, error: 'Gagal upload' });
  }
});

async function cleanupFile(path) {
  if (!path) return;
  try {
    await fs.unlink(path);
    console.log(`🧹 File dihapus: ${path}`);
  } catch (e) {
    if (e.code !== 'ENOENT') console.warn('⚠️ Gagal hapus file:', e.message);
  }
}

module.exports = router;