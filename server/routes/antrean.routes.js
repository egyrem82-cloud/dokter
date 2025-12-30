// server/routes/antrean.routes.js
const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const { pool } = require('../config/database');

// ✅ Ambil semua antrean (untuk admin)
router.get('/', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    const result = await pool.query(`
      SELECT 
        id::varchar, 
        user_id::bigint, 
        dokter_id::integer, 
        jenis, 
        keluhan, 
        status, 
        nomor_urut, 
        created_at, 
        updated_at
      FROM antrean
      ORDER BY created_at DESC
    `);
    
    const antreanWithDetails = await Promise.all(result.rows.map(async (antrean) => {
      let userData = {};
      if (antrean.user_id) {
        const userResult = await pool.query(
          `SELECT nama_lengkap, email, no_hp FROM users WHERE id = $1`,
          [antrean.user_id]
        );
        userData = userResult.rows[0] || {};
      }
      
      let dokterData = {};
      if (antrean.dokter_id) {
        const dokterResult = await pool.query(
          `SELECT name, specialty FROM doctors WHERE id = $1`,
          [antrean.dokter_id]
        );
        dokterData = dokterResult.rows[0] || {};
      }
      
      return {
        ...antrean,
        nama_pasien: userData.nama_lengkap || '–',
        email_pasien: userData.email || '–',
        no_hp: userData.no_hp || '–',
        nama_dokter: dokterData.name || '–',
        spesialisasi: dokterData.specialty || '–'
      };
    }));
    
    res.json(antreanWithDetails);
  } catch (err) {
    console.error('❌ Get antrean error:', err);
    res.status(500).json({ error: 'Gagal ambil data antrean' });
  }
});

// ✅ Ambil antrean untuk dokter yang sedang login
router.get('/dokter/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const dokterId = parseInt(id);
    
    if (isNaN(dokterId) || dokterId <= 0) {
      return res.status(400).json({ error: 'ID dokter tidak valid' });
    }

    if (req.user.role !== 'dokter' || req.user.id !== dokterId) {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    const result = await pool.query(`
      SELECT 
        a.id::varchar,
        a.user_id::bigint,
        a.dokter_id::integer,
        a.jenis,
        a.keluhan,
        a.status,
        a.nomor_urut,
        a.created_at,
        a.updated_at
      FROM antrean a
      WHERE a.dokter_id = $1
      ORDER BY a.created_at DESC
    `, [dokterId]);
    
    const antreanWithDetails = await Promise.all(result.rows.map(async (antrean) => {
      let userData = {};
      if (antrean.user_id) {
        const userResult = await pool.query(
          `SELECT nama_lengkap FROM users WHERE id = $1`,
          [antrean.user_id]
        );
        userData = userResult.rows[0] || {};
      }
      
      return {
        ...antrean,
        nama_pasien: userData.nama_lengkap || 'Pasien',
        keluhan: antrean.keluhan || '–'
      };
    }));
    
    res.json(antreanWithDetails);
  } catch (err) {
    console.error('❌ Get dokter antrean error:', err);
    res.status(500).json({ error: 'Gagal ambil data antrean' });
  }
});

// ✅ Ambil antrean milik user yang sedang login
router.get('/user', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    if (!userId) {
      return res.status(400).json({ error: 'User ID tidak ditemukan' });
    }

    const result = await pool.query(`
      SELECT 
        id::varchar,
        user_id::bigint,
        dokter_id::integer,
        jenis,
        keluhan,
        status,
        nomor_urut,
        created_at,
        updated_at
      FROM antrean
      WHERE user_id = $1
      ORDER BY created_at DESC
    `, [userId]);
    
    const antreanWithDetails = await Promise.all(result.rows.map(async (antrean) => {
      let dokterData = {};
      if (antrean.dokter_id) {
        const dokterResult = await pool.query(
          `SELECT name, specialty FROM doctors WHERE id = $1`,
          [antrean.dokter_id]
        );
        dokterData = dokterResult.rows[0] || {};
      }
      
      return {
        ...antrean,
        nama_dokter: dokterData.name || '–',
        spesialisasi: dokterData.specialty || '–'
      };
    }));
    
    res.json({ success: true, data: antreanWithDetails });
  } catch (err) {
    console.error('❌ Get user antrean error:', err);
    res.status(500).json({ success: false, error: 'Gagal ambil data antrean' });
  }
});

// ✅ Terima antrean (dokter)
router.put('/:id/terima', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    
    if (req.user.role !== 'dokter') {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    if (!id || id === 'undefined') {
      return res.status(400).json({ error: 'ID antrean wajib diisi' });
    }

    const check = await pool.query(
      'SELECT id, dokter_id FROM antrean WHERE id = $1',
      [id]
    );
    
    if (check.rows.length === 0) {
      return res.status(404).json({ error: 'Antrean tidak ditemukan' });
    }
    
    if (check.rows[0].dokter_id !== req.user.id) {
      return res.status(403).json({ error: 'Antrean bukan milik Anda' });
    }

    await pool.query(
      'UPDATE antrean SET status = $1, updated_at = NOW() WHERE id = $2',
      ['dipanggil', id]
    );
    
    res.json({ success: true, message: 'Antrean diterima', id });
  } catch (err) {
    console.error('❌ Terima antrean error:', err);
    res.status(500).json({ success: false, error: 'Gagal terima antrean' });
  }
});

// ✅ Tolak antrean (dokter)
router.put('/:id/tolak', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    
    if (req.user.role !== 'dokter') {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    if (!id) {
      return res.status(400).json({ error: 'ID antrean wajib diisi' });
    }

    const check = await pool.query(
      'SELECT id, dokter_id FROM antrean WHERE id = $1',
      [id]
    );
    
    if (check.rows.length === 0) {
      return res.status(404).json({ error: 'Antrean tidak ditemukan' });
    }
    
    if (check.rows[0].dokter_id !== req.user.id) {
      return res.status(403).json({ error: 'Antrean bukan milik Anda' });
    }

    await pool.query(
      'UPDATE antrean SET status = $1, updated_at = NOW() WHERE id = $2',
      ['dibatalkan', id]
    );
    
    res.json({ success: true, message: 'Antrean ditolak', id });
  } catch (err) {
    console.error('❌ Tolak antrean error:', err);
    res.status(500).json({ success: false, error: 'Gagal tolak antrean' });
  }
});

// ✅ Panggil antrean (admin)
router.put('/:id/call', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ error: 'ID antrean wajib diisi' });
    }

    const result = await pool.query(
      'UPDATE antrean SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING id',
      ['dipanggil', id]
    );
    
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Antrean tidak ditemukan' });
    }

    res.json({ success: true, message: 'Antrean dipanggil', id });
  } catch (err) {
    console.error('❌ Call antrean error:', err);
    res.status(500).json({ success: false, error: 'Gagal panggil antrean' });
  }
});

// ✅ Selesai antrean (admin)
router.put('/:id/finish', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ error: 'ID antrean wajib diisi' });
    }

    const result = await pool.query(
      `UPDATE antrean 
       SET status = $1, updated_at = NOW() 
       WHERE id = $2 AND status IN ('menunggu', 'dipanggil') 
       RETURNING id`,
      ['selesai', id]
    );
    
    if (result.rowCount === 0) {
      return res.status(400).json({ error: 'Antrean tidak dapat diselesaikan (status tidak sesuai)' });
    }

    res.json({ success: true, message: 'Antrean selesai', id });
  } catch (err) {
    console.error('❌ Finish antrean error:', err);
    res.status(500).json({ success: false, error: 'Gagal selesaikan antrean' });
  }
});

// ✅ Batal antrean (admin)
router.put('/:id/cancel', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ error: 'ID antrean wajib diisi' });
    }

    const result = await pool.query(
      `UPDATE antrean 
       SET status = $1, updated_at = NOW() 
       WHERE id = $2 AND status IN ('menunggu', 'dipanggil') 
       RETURNING id`,
      ['dibatalkan', id]
    );
    
    if (result.rowCount === 0) {
      return res.status(400).json({ error: 'Antrean tidak dapat dibatalkan (status tidak sesuai)' });
    }

    res.json({ success: true, message: 'Antrean dibatalkan', id });
  } catch (err) {
    console.error('❌ Cancel antrean error:', err);
    res.status(500).json({ success: false, error: 'Gagal batalkan antrean' });
  }
});

// ✅ POST: Buat antrean baru (untuk pasien) — SESUAI STRUKTUR TABEL LU
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { nama_lengkap, no_hp, jenis, keluhan } = req.body;
    const userId = req.user.id;

    if (!nama_lengkap?.trim()) {
      return res.status(400).json({ error: 'Nama lengkap wajib diisi' });
    }
    if (!no_hp?.trim()) {
      return res.status(400).json({ error: 'No. HP wajib diisi' });
    }
    if (!jenis) {
      return res.status(400).json({ error: 'Jenis pelayanan wajib dipilih' });
    }

    // ✅ Ambil nomor urut terakhir + 1 (hanya angka)
    const last = await pool.query(`
      SELECT MAX(nomor_urut) as max_nomor FROM antrean 
      WHERE DATE(created_at) = CURRENT_DATE AND jenis = $1
    `, [jenis]);

    const nomorUrut = (last.rows[0]?.max_nomor || 0) + 1;

    // ✅ Generate `id` sebagai VARCHAR (sesuai screenshot)
    const id = `${jenis.substring(0,1).toUpperCase()}${Date.now().toString().slice(-8)}`;

    // ✅ Insert dengan tipe data sesuai: id=VARCHAR, nomor_urut=INTEGER
    const result = await pool.query(`
      INSERT INTO antrean (id, user_id, dokter_id, jenis, keluhan, status, nomor_urut, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
      RETURNING *
    `, [
      id,               // ✅ VARCHAR
      userId,           // ✅ BIGINT
      null,             // dokter_id
      jenis,            // ✅ VARCHAR
      keluhan?.trim() || '', // ✅ TEXT
      'menunggu',       // ✅ VARCHAR
      nomorUrut        // ✅ INTEGER
    ]);

    res.status(201).json({ 
      success: true, 
      message: 'Antrean berhasil dibuat',
      data: result.rows[0]
    });

  } catch (err) {
    console.error('[POST Antrean] Error:', err);
    if (err.code === '23502') { // not_null_violation
      return res.status(400).json({ success: false, error: 'Field wajib tidak boleh kosong' });
    }
    if (err.code === '22P02') { // invalid_text_representation
      return res.status(400).json({ success: false, error: 'Tipe data tidak sesuai (harus angka untuk nomor)' });
    }
    res.status(500).json({ 
      success: false, 
      error: 'Gagal membuat antrean',
      detail: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
});
// ✅ Ambil antrean untuk dokter sendiri
router.get('/dokter/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const dokterId = parseInt(id);
    
    // Validasi ID
    if (isNaN(dokterId) || dokterId <= 0) {
      return res.status(400).json({ error: 'ID dokter tidak valid' });
    }

    // Cek apakah user adalah dokter dan id sesuai
    if (req.user.role !== 'dokter' || req.user.id !== dokterId) {
      return res.status(403).json({ error: 'Akses ditolak' });
    }

    // ✅ Ambil antrean + data pasien
    const result = await pool.query(`
      SELECT 
        a.id,
        a.user_id,
        a.jenis,
        a.keluhan,
        a.status,
        a.created_at,
        u.nama_lengkap AS nama_pasien,
        u.no_hp,
        u.email
      FROM antrean a
      LEFT JOIN users u ON a.user_id = u.id
      WHERE a.dokter_id = $1
      ORDER BY a.created_at DESC
    `, [dokterId]);
    
    res.json(result.rows);
  } catch (err) {
    console.error('Get dokter antrean error:', err);
    res.status(500).json({ error: 'Gagal ambil data antrean' });
  }
});
module.exports = router;