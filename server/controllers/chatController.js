// server/controllers/chatController.js
const axios = require('axios');
const apiKeyRotator = require('../utils/apiKeyRotator');
const MedicalPrompt = require('../utils/medicalPrompt');

// ✅ SATU-SATUNYA MODEL FREE TIER YANG STABIL & TERSEDIA DI PUBLIC API (Des 2025)
const GEMINI_MODEL = 'gemini-2.5-flash-lite';

exports.sendMessage = async (req, res) => {
  const { message, doctorId = 2 } = req.body;
  const cleanMessage = MedicalPrompt.sanitizeInput(message);
  if (!cleanMessage) {
    return res.status(400).json({ error: 'Pesan tidak valid' });
  }

  const doctorName = getDoctorName(doctorId);
  const fullPrompt = MedicalPrompt.create(doctorName, cleanMessage);

  const apiKey = apiKeyRotator.getNextKey(GEMINI_MODEL);
  if (!apiKey) {
    return res.json({
      success: true,
      reply: getFallback(doctorId, cleanMessage),
      usedKey: 'rpd-exhausted'
    });
  }

  try {
    // ✅ FIX KRITIS: URL TANPA SPASI, v1, model resmi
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
    if (!reply) {
      throw new Error('Empty reply from model');
    }

    return res.json({
      success: true,
      reply,
      usedKey: `flash-${apiKey.substring(0, 6)}`,
      model: GEMINI_MODEL
    });

  } catch (error) {
    const status = error.response?.status;
    const errMsg = error.message || 'Unknown error';

    console.error(`❌ [${GEMINI_MODEL}] HTTP ${status || 'N/A'} | Key: ${apiKey.substring(0, 8)}... |`, errMsg);
    console.error('   Prompt length:', fullPrompt.length, 'chars');

    // Mark key failed on quota/auth errors
    if ([400, 403, 429].includes(status)) {
      apiKeyRotator.markFailed(apiKey);
    }

    // Fallback lokal tetap aktif
    return res.json({
      success: true,
      reply: getFallback(doctorId, cleanMessage),
      usedKey: `fallback-${status || 'network'}`
    });
  }
};

// Helper: Nama dokter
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

// Helper: Fallback respons lokal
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