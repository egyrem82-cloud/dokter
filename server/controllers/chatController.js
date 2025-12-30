// server/controllers/chatController.js
const axios = require('axios');
const apiKeyRotator = require('../utils/apiKeyRotator');
const MedicalPrompt = require('../utils/medicalPrompt');
const { pool } = require('../config/database');

// ✅ SATU-SATUNYA MODEL FREE TIER YANG STABIL (Des 2025)
const GEMINI_MODEL = 'gemini-2.5-flash-lite';

// ✅ HELPER: nama dokter
function getDoctorName(id) {
  const doctors = {
    1: "dr. Sad Omega Kencanawaty",
    2: "dr. Haryo Hadiatho",
    3: "dr. Reny Endyawati",
    4: "dr. Debora Singgih",
    5: "drg. Sella Dumaika Desmonda"
  };
  return doctors[id] || "Dokter Umum";
}

// ✅ HELPER: fallback lokal
function getFallback(doctorId, msg = '') {
  const lower = msg.toLowerCase();
  if (lower.includes('batuk') || lower.includes('demam')) {
    return "Demam/batuk >3 hari? Istirahat, paracetamol, air hangat. Jika sesak/tinggi terus, ke klinik.";
  }
  if (lower.includes('sakit perut') || lower.includes('diare')) {
    return "Hindari pedas & susu. Minum oralit. Jika muntah/diare >24 jam, segera ke klinik.";
  }
  if (doctorId === 5) {
    return "Untuk sakit gigi: hindari manis & keras. Segera periksa ke klinik gigi.";
  }
  return "Terima kasih. Untuk diagnosis akurat, silakan ke Klinik Asy-Syifa Husada.";
}

// ✅ POST: Kirim pesan → AI → simpan ke DB
exports.sendMessage = async (req, res) => {
  const { message, doctorId = 2 } = req.body;
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ success: false, error: 'User tidak terautentikasi' });
  }

  const cleanMessage = MedicalPrompt.sanitizeInput(message);
  if (!cleanMessage) {
    return res.status(400).json({ success: false, error: 'Pesan tidak valid' });
  }

  // ✅ Generate session_id (format: user_dokter_timestamp)
  const sessionId = `${userId}_${doctorId}_${Date.now()}`;
  
  try {
    // 1. Simpan pesan user ke chat_messages
    await pool.query(`
      INSERT INTO chat_messages (session_id, sender, message, created_at)
      VALUES ($1, $2, $3, NOW())
    `, [sessionId, 'user', cleanMessage]);

    // 2. Buat/update session di chat_sessions
    const sessionCheck = await pool.query(`
      SELECT id FROM chat_sessions 
      WHERE session_id = $1 AND user_id = $2
    `, [sessionId, userId]);

    if (sessionCheck.rows.length === 0) {
      await pool.query(`
        INSERT INTO chat_sessions (session_id, user_id, doctor_id, status, keluhan, created_at, updated_at)
        VALUES ($1, $2, $3, 'berlangsung', $4, NOW(), NOW())
      `, [sessionId, userId, doctorId, cleanMessage]);
    } else {
      await pool.query(`
        UPDATE chat_sessions 
        SET updated_at = NOW(), status = 'berlangsung'
        WHERE session_id = $1
      `, [sessionId]);
    }

    // 3. Dapatkan balasan AI
    const doctorName = getDoctorName(doctorId);
    const fullPrompt = MedicalPrompt.create(doctorName, cleanMessage);
    const apiKey = apiKeyRotator.getNextKey(GEMINI_MODEL);

    let aiReply = getFallback(doctorId, cleanMessage); // default fallback
    let usedKey = 'fallback';

    if (apiKey) {
      try {
        // ✅ FIX KRITIS: URL TANPA SPASI! ✅
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;
        
        const response = await axios.post(url, {
          contents: [{ parts: [{ text: fullPrompt }] }],
          generationConfig: {
            maxOutputTokens: 200,
            temperature: 0.2,
            topP: 0.8
          }
        }, { timeout: 10000 });

        const reply = response.data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (reply) {
          aiReply = reply;
          usedKey = `flash-${apiKey.substring(0, 6)}`;
        }
      } catch (err) {
        const status = err.response?.status;
        if ([400, 403, 429].includes(status)) {
          apiKeyRotator.markFailed(apiKey);
        }
        console.error(`[AI] Error with key ${apiKey.substring(0, 8)}:`, err.message);
      }
    }

    // 4. Simpan balasan AI ke chat_messages
    await pool.query(`
      INSERT INTO chat_messages (session_id, sender, message, created_at)
      VALUES ($1, $2, $3, NOW())
    `, [sessionId, 'ai', aiReply]);

    // 5. Update session
    await pool.query(`
      UPDATE chat_sessions 
      SET updated_at = NOW(), status = 'selesai'
      WHERE session_id = $1
    `, [sessionId]);

    // ✅ Response sukses
    res.json({
      success: true,
      reply: aiReply,
      sessionId: sessionId,
      usedKey
    });

  } catch (err) {
    console.error('[Chat Send Error]:', err);
    res.status(500).json({
      success: false,
      error: 'Gagal mengirim pesan',
      detail: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};

// ✅ GET: Riwayat chat (list semua sesi)
exports.getChatHistory = async (req, res) => {
  try {
    const userId = req.user.id;

    // Gunakan struktur tabel lu: chat_sessions
    const result = await pool.query(`
      SELECT 
  cs.session_id,
  cs.user_id,
  cs.doctor_id,
  cs.status,
  cs.keluhan,
  cs.diagnosis,
  cs.created_at AS created_at,   -- ✅ Jelas: dari chat_sessions
  cs.updated_at AS updated_at,   -- ✅ Jelas: dari chat_sessions
  d.name AS nama_dokter,
  d.specialty AS spesialisasi
FROM chat_sessions cs
LEFT JOIN doctors d ON cs.doctor_id = d.id
WHERE cs.user_id = $1
ORDER BY cs.updated_at DESC  -- ✅ cs.updated_at
    `, [userId]);

    const data = result.rows.map(row => ({
      id: row.session_id,
      chatId: row.session_id,
      doctor: row.nama_dokter || `Dokter ID ${row.doctor_id}`,
      specialty: row.spesialisasi || 'Umum',
      date: row.updated_at || row.created_at,
      status: row.status,
      diagnosis: row.diagnosis || '–',
      keluhan: row.keluhan || '–',
      message_count: parseInt(row.message_count) || 0
    }));

    res.json({
      success: true,
      data,
      count: data.length
    });

  } catch (err) {
    console.error('[Chat History Error]:', err);
    // Fallback: kembalikan array kosong (jangan error)
    res.json({
      success: true,
      data: [],
      count: 0,
      message: 'Riwayat chat sementara tidak tersedia'
    });
  }
};

// ✅ GET: Detail chat (pesan per sesi)
exports.getChatSession = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user.id;

    // Verifikasi ownership
    const session = await pool.query(`
      SELECT * FROM chat_sessions 
      WHERE session_id = $1 AND user_id = $2
    `, [sessionId, userId]);

    if (session.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Sesi chat tidak ditemukan'
      });
    }

    // Ambil pesan
    const messages = await pool.query(`
      SELECT sender, message, 
             TO_CHAR(created_at AT TIME ZONE 'Asia/Jakarta', 'HH24:MI') AS time
      FROM chat_messages 
      WHERE session_id = $1
      ORDER BY created_at ASC
    `, [sessionId]);

    res.json({
      success: true,
      data: {
        session: session.rows[0],
        messages: messages.rows
      }
    });

  } catch (err) {
    console.error('[Chat Session Error]:', err);
    res.status(500).json({
      success: false,
      error: 'Gagal memuat detail chat'
    });
  }
};