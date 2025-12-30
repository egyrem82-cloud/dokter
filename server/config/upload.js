// config/upload.js
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
require('dotenv').config();

// 🔐 UPLOAD_DIR — relatif terhadap PROJECT ROOT, bukan server/
const PROJECT_ROOT = path.resolve(__dirname, '..', '..'); // D:\project-klinik-001\klinik-sehat
const RAW_UPLOAD_DIR = process.env.UPLOAD_DIR || 'public/uploads';
const UPLOAD_DIR = path.resolve(PROJECT_ROOT, RAW_UPLOAD_DIR);

// ✅ Security check yang realistis (tanpa false positive)
if (!UPLOAD_DIR.startsWith(PROJECT_ROOT + path.sep)) {
  throw new Error(`UPLOAD_DIR (${RAW_UPLOAD_DIR}) mencoba keluar dari project root`);
}

// ✅ Lazy init folder
const ensureUploadDir = async () => {
  try {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    console.log(`📁 Upload dir ready: ${UPLOAD_DIR}`);
  } catch (err) {
    console.error('❌ Gagal buat folder upload:', err.message);
    throw new Error('Upload directory tidak bisa dibuat');
  }
};

// 🔐 Filename generator (aman)
const generateSafeFilename = (originalname) => {
  const ext = path.extname(originalname).toLowerCase();
  const allowed = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
  if (!allowed.includes(ext)) throw new Error(`Ekstensi tidak diizinkan: ${ext}`);
  
  const basename = path.basename(originalname, ext)
    .replace(/[^a-z0-9]/gi, '_')
    .substring(0, 20) || 'avatar';
  
  const suffix = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
  return `profile_${basename}_${suffix}${ext}`;
};

// 🔐 Filter
const fileFilter = (req, file, cb) => {
  const mime = file.mimetype.toLowerCase();
  const ext = path.extname(file.originalname).toLowerCase();
  const okMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  const okExts = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
  
  if (!okMimes.includes(mime)) return cb(new Error('Hanya JPG/PNG/WEBP/GIF'));
  if (!okExts.includes(ext)) return cb(new Error(`Ekstensi ${ext} tidak diizinkan`));
  cb(null, true);
};

// 🔐 Storage
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    try {
      await ensureUploadDir();
      cb(null, UPLOAD_DIR);
    } catch (err) {
      cb(err);
    }
  },
  filename: (req, file, cb) => {
    try {
      cb(null, generateSafeFilename(file.originalname));
    } catch (err) {
      cb(err);
    }
  }
});

// ✅ Middleware & error handler
const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }
}).single('avatar');

const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const msg = {
      'LIMIT_FILE_SIZE': 'File terlalu besar (maks. 5 MB)',
      'LIMIT_UNEXPECTED_FILE': 'Field harus "avatar"',
      'FILE_FILTER': 'Hanya gambar (JPG/PNG/WEBP/GIF)'
    }[err.code] || 'Upload gagal';
    return res.status(400).json({ success: false, error: msg });
  }
  next(err);
};

module.exports = { upload, handleMulterError };