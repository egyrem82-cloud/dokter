# 🏥 Dyraadoc - Sistem Klinik Asy-Syifa Husada

Aplikasi web manajemen klinik dengan fitur antrian, jadwal dokter, chat AI, dan riwayat pasien.

---

## 📊 Database Schema - Users Table

### Struktur Tabel `users`
```sql
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(50) PRIMARY KEY,
  email VARCHAR(100) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  nama_lengkap VARCHAR(100) NOT NULL,
  role VARCHAR(50) DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  alamat TEXT NOT NULL DEFAULT 'Alamat tidak diketahui',
  no_hp VARCHAR(20),
  foto_profile VARCHAR(255),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP
);
```

### Kolom Users
| Kolom | Tipe | Constraint | Deskripsi |
|-------|------|-----------|-----------|
| `id` | VARCHAR(50) | PRIMARY KEY | ID unik pengguna |
| `email` | VARCHAR(100) | NOT NULL | Email pengguna |
| `password_hash` | VARCHAR(255) | NOT NULL | Hash password (bcrypt) |
| `nama_lengkap` | VARCHAR(100) | NOT NULL | Nama lengkap user |
| `role` | VARCHAR(50) | DEFAULT 'user' | Role (user/admin/doctor) |
| `created_at` | TIMESTAMP | DEFAULT NOW | Waktu dibuat |
| `alamat` | TEXT | DEFAULT 'Alamat tidak diketahui' | Alamat pengguna |
| `no_hp` | VARCHAR(20) | NULL | Nomor HP |
| `foto_profile` | VARCHAR(255) | NULL | URL foto profil |
| `updated_at` | TIMESTAMP | DEFAULT NOW | Waktu diupdate |
| `deleted_at` | TIMESTAMP | NULL | Waktu soft delete |

### Indexes
```sql
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_created_at ON users(created_at);
```

### Model Methods (User.js)
- `findByEmailOrUsername(identifier)` - Cari user by email
- `create(userData)` - Create user baru
- `findById(id)` - Cari user by ID
- `updateFotoProfile(id, fotoUrl)` - Update foto profile
- `update(id, userData)` - Update data user
- `verifyPassword(inputPassword, storedHash)` - Verify password
- `softDelete(id)` - Soft delete user

---

## 📋 Prasyarat

- Node.js (v14+)
- PostgreSQL (v12+)
- npm atau yarn

## 🚀 Instalasi & Setup

### 1. Clone Repository
```bash
cd d:\project-klinik-001\klinik-sehat\server
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Setup Database (Windows)
```bash
# Pastikan PostgreSQL sudah running
setup-db.bat
```

Atau untuk Linux/Mac:
```bash
./setup-db.sh
```

Atau manual dengan psql:
```bash
psql -U postgres -d dyraadoc-klinik -f database.sql
```

### 4. Konfigurasi Environment
Edit file `.env` sesuai kebutuhan:
```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=dyraadoc-klinik
DB_USER=postgres
DB_PASSWORD=postgrest
JWT_SECRET=your_secret_key_here
NODE_ENV=development
PORT=3000
```

### 5. Jalankan Server
```bash
npm start
```

Atau untuk development dengan hot-reload:
```bash
npm run dev
```

Server akan jalan di: `http://localhost:3000`

## 📁 Struktur Folder

```
server/
├── app.js              # Main Express app
├── config/             # Konfigurasi (database, environment)
├── controllers/        # Business logic
├── middleware/         # Auth, rate limiter, dll
├── models/            # Database models
├── routes/            # API routes
├── utils/             # Helper functions
├── database.sql       # Database schema
└── .env               # Environment variables

public/
├── index.html         # Landing page
├── login.html         # Login
├── daftar.html        # Registration
├── dashboard.html     # Dashboard
├── antrean.html       # Queue management
├── riwayat-antrean.html # Queue history
├── jadwal-dokter.html # Doctor schedule
├── pilih-dokter.html  # Konsultasi
├── chat-dokter.html   # Chat with doctor
└── assets/
    ├── css/           # Stylesheets
    └── js/            # JavaScript
        ├── api.js     # API client
        ├── auth.js    # Authentication
        ├── chat.js    # Chat functionality
        └── ...
```

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login
- `POST /api/auth/test-login` - Test login (dev only)
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update profile

### Queue Management
- `GET /api/antrean` - Get all queues (today)
- `POST /api/antrean` - Create new queue
- `GET /api/antrean/saya` - Get my queue
- `PUT /api/antrean/:id` - Update queue status

### Doctor & Schedule
- `GET /api/doctors/schedule` - Get doctor schedule
- `GET /api/doctors/schedule/:id` - Get specific doctor schedule

### Chat
- `POST /api/chat/send` - Send message to doctor

### Health
- `GET /health` - Health check endpoint

## 🔐 Security Features

- ✅ JWT Token-based authentication
- ✅ Password hashing with bcrypt
- ✅ Rate limiting
- ✅ CORS enabled
- ✅ SQL injection prevention (parameterized queries)
- ✅ XSS protection

## 🧪 Testing

### Test Login Endpoint (Development Only)
```bash
curl -X POST http://localhost:3000/api/auth/test-login
```

### Health Check
```bash
curl http://localhost:3000/health
```

### Create Queue
```bash
curl -X POST http://localhost:3000/api/antrean \
  -H "Content-Type: application/json" \
  -d '{
    "jenis": "umum",
    "keluhan": "Demam tinggi",
    "nama": "John Doe",
    "no_hp": "081234567890"
  }'
```

## 📝 Features

- ✅ User Authentication (Register/Login)
- ✅ Queue Management (Ambil Nomor Antrean)
- ✅ Queue History (Riwayat Antrean)
- ✅ Doctor Schedule (Jadwal Dokter)
- ✅ Doctor Consultation (Pilih Dokter)
- ✅ AI Doctor Chat (Chat dengan Dokter)
- ✅ Profile Management (Pengaturan Profil)
- ✅ Real-time Updates (Auto-refresh)
- ✅ Responsive Design
- ✅ Offline Support (localStorage fallback)

## 🐛 Troubleshooting

### Database Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:5432
```
- Pastikan PostgreSQL sudah running
- Check DB credentials di `.env`
- Jalankan `setup-db.bat` atau `./setup-db.sh`

### JWT_SECRET Not Set
```
Error: JWT_SECRET wajib di-set di environment!
```
- Pastikan `.env` file exist
- Set `JWT_SECRET` di `.env`
- Restart server

### CORS Error
```
Access to XMLHttpRequest blocked by CORS policy
```
- Pastikan API base URL di frontend sesuai
- Check CORS configuration di `app.js`

### Port Already in Use
```
Error: listen EADDRINUSE :::3000
```
- Ubah PORT di `.env`
- Atau kill process yang menggunakan port 3000:
  ```bash
  # Windows
  netstat -ano | findstr :3000
  taskkill /PID <PID> /F
  
  # Linux/Mac
  lsof -ti:3000 | xargs kill -9
  ```

## 📞 Support

Untuk bantuan, silakan hubungi:
- Email: support@dyraadoc.id
- WhatsApp: +62-812-3456-7890

## 📄 License

MIT License - 2025 Dyraadoc
