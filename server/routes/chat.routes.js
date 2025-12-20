// server/routes/chat.routes.js
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth'); // ✅ pastikan path benar
const chatController = require('../controllers/chatController');

// ✅ WAJIB: protected route
router.post('/send', auth, chatController.sendMessage);

module.exports = router;