// server/routes/chat.routes.js
const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const { pool } = require('../config/database');
const chatController = require('../controllers/chatController');

// ✅ GET: Riwayat chat (pakai chat_sessions & chat_messages)
router.get('/history', authMiddleware, chatController.getChatHistory);

// ✅ GET: Detail chat (pesan per session)
router.get('/session/:sessionId', authMiddleware, chatController.getChatSession);

// ✅ POST: Kirim pesan & dapatkan balasan AI
router.post('/send', authMiddleware, chatController.sendMessage);

module.exports = router;