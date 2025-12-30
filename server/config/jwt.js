// server/config/jwt.js
const jwt = require('jsonwebtoken');
const { JWT_SECRET, JWT_ISSUER, JWT_ALGORITHM, JWT_EXPIRES_IN } = require('./env');

/**
 * Generate JWT token dengan payload + issuer otomatis
 * @param {Object} payload - Data user (id, role, dll)
 * @returns {string} JWT token
 */
function generateToken(payload) {
  // 🔥 SISIPKAN ISS KE PAYLOAD (bukan cuma di options)
  const tokenPayload = {
    ...payload,
    iss: JWT_ISSUER  // ✅ INI YANG MEMBUAT `iss` ADA DI DECODED JWT
  };

  return jwt.sign(tokenPayload, JWT_SECRET, {
    algorithm: JWT_ALGORITHM,
    expiresIn: JWT_EXPIRES_IN
    // ❌ JANGAN taruh `issuer` di sini — cukup di payload
  });
}

/**
 * Verifikasi JWT token
 * @param {string} token - JWT token
 * @returns {Object} decoded payload
 * @throws {Error} jika token tidak valid
 */
function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET, {
      algorithms: [JWT_ALGORITHM],
      issuer: JWT_ISSUER  // ✅ Validasi strict
    });
  } catch (err) {
    console.error('❌ [JWT] Verify error:', err.message);
    throw new Error('Token tidak valid atau kadaluarsa');
  }
}

module.exports = { generateToken, verifyToken };