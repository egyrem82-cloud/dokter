// ===== DASHBOARD.JS - Logic untuk Halaman Dashboard =====
document.addEventListener('DOMContentLoaded', initDashboard);

/**
 * Initialize dashboard
 */
async function initDashboard() {
  const user = JSON.parse(localStorage.getItem('user'));
  const token = localStorage.getItem('token');

  // 🔐 Redirect ke login jika belum login
  if (!user || !token) {
    showToast('🔐 Silakan login terlebih dahulu', 'error');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 1500);
    return;
  }

  // Show loading
  showLoading(true);

  // Simulate data loading
  await new Promise(resolve => setTimeout(resolve, 600));

  try {
    renderUserInfo(user);
    renderDashboardContent(user);
    startClock();

    // Setup logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', handleLogout);
    }
  } catch (err) {
    console.error('❌ Dashboard error:', err);
    showToast('⚠️ Gagal memuat dashboard. Coba refresh halaman.', 'error');
  } finally {
    showLoading(false);
  }
}

/**
 * Render user info di header (dengan null safety)
 */
function renderUserInfo(user) {
  const initials = getInitials(user.nama_lengkap || user.username || 'U');
  
  safeSetText('user-avatar', initials);
  safeSetText('user-greeting', `Halo, ${user.nama_lengkap || user.username}!`);
  safeSetText('user-email', user.email || '—');
  
  // Update role badge
  const badge = document.getElementById('user-role-badge');
  if (badge) {
    const isAdmin = user.role === 'admin';
    badge.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
        <path fill-rule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clip-rule="evenodd"/>
      </svg>
      ${isAdmin ? 'Admin' : 'Pasien'}
    `;
    badge.className = `role-badge ${isAdmin ? 'admin' : 'user'}`;
  }
}

/**
 * Render dashboard content based on role (null-safe)
 */
function renderDashboardContent(user) {
  const container = document.getElementById('dashboard-content');
  const statsContainer = document.getElementById('quick-stats');

  // ✅ Pastikan container ada
  if (!container) {
    console.error('❌ Element #dashboard-content tidak ditemukan');
    return;
  }

  if (user.role === 'admin') {
    // Admin Dashboard
    if (statsContainer) {
      statsContainer.style.display = 'block';
      statsContainer.innerHTML = `
        <h2>📊 Statistik Klinik</h2>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-value" id="stat-doctors">5</div>
            <div class="stat-label">👨‍⚕️ Total Dokter</div>
          </div>
          <div class="stat-card">
            <div class="stat-value" id="stat-patients">24</div>
            <div class="stat-label">🧑 Total Pasien</div>
          </div>
          <div class="stat-card">
            <div class="stat-value" id="stat-queue">8</div>
            <div class="stat-label">🎫 Antrean Hari Ini</div>
          </div>
          <div class="stat-card">
            <div class="stat-value" id="stat-consultations">156</div>
            <div class="stat-label">💬 Total Konsultasi</div>
          </div>
        </div>
      `;
      animateStats();
    } else {
      console.warn('ℹ️ #quick-stats tidak ditemukan — statistik dilewati');
    }

    container.innerHTML = `
      <h2>Dashboard Admin</h2>
      <p>Kelola data klinik dan monitor aktivitas sistem</p>
      
      <h3>⚡ Aksi Cepat</h3>
      <div class="action-grid">
        <a href="#" class="action-card disabled" title="Fitur dalam pengembangan">
          <div class="card-icon">👥</div>
          <h3 class="card-title">Kelola Dokter</h3>
          <p class="card-desc">Tambah, edit, atau hapus data dokter</p>
        </a>
        <a href="#" class="action-card disabled" title="Fitur dalam pengembangan">
          <div class="card-icon">📋</div>
          <h3 class="card-title">Lihat Antrean</h3>
          <p class="card-desc">Monitor antrean pasien hari ini</p>
        </a>
        <a href="jadwal-dokter.html" class="action-card">
          <div class="card-icon">📅</div>
          <h3 class="card-title">Lihat Jadwal Dokter</h3>
          <p class="card-desc">Atur jadwal praktik dokter</p>
        </a>
        <a href="#" class="action-card disabled" title="Fitur dalam pengembangan">
          <div class="card-icon">📊</div>
          <h3 class="card-title">Laporan</h3>
          <p class="card-desc">Lihat laporan dan statistik</p>
        </a>
      </div>

      <div class="tips-section">
        <h3>💡 Info Sistem</h3>
        <p>Sistem berjalan normal. ${getCurrentGreeting()}</p>
      </div>
    `;

  } else {
    // User/Patient Dashboard — TETAP "Chat Dokter", langsung ke dr. Haryo (ID=2)
    if (statsContainer) {
      statsContainer.style.display = 'none';
    }

    container.innerHTML = `
      <h2>Dashboard Pasien</h2>
      <p>Selamat datang, ${user.nama_lengkap || 'Pasien'}. Apa yang bisa kami bantu hari ini?</p>
      
      <h3>⚡ Menu Utama</h3>
      <div class="action-grid">
        <a href="jadwal-dokter.html" class="action-card">
          <div class="card-icon">📅</div>
          <h3 class="card-title">Lihat Jadwal Dokter</h3>
          <p class="card-desc">Cek ketersediaan dokter dan jadwal praktik</p>
        </a>
        <a href="pilih-dokter.html" class="action-card"> <!-- ✅ TETAP CHAT DOKTER -->
          <div class="card-icon">💬</div>
          <h3 class="card-title">Chat Dokter</h3>
          <p class="card-desc">Konsultasi langsung dengan dr. Haryo (Umum)</p>
        </a>
        <a href="#" class="action-card disabled" title="Fitur dalam pengembangan">
          <div class="card-icon">🎫</div>
          <h3 class="card-title">Ambil Nomor Antrean</h3>
          <p class="card-desc">Daftar antrean online untuk kunjungan</p>
        </a>
        <a href="#" class="action-card disabled" title="Fitur dalam pengembangan">
          <div class="card-icon">📝</div>
          <h3 class="card-title">Riwayat Konsultasi</h3>
          <p class="card-desc">Lihat riwayat konsultasi Anda</p>
        </a>
      </div>

      <div class="tips-section">
        <h3>💡 Tips Kesehatan Hari Ini</h3>
        <p>${getHealthTip()}</p>
      </div>
    `;
  }
}

/**
 * Handle logout
 */
function handleLogout() {
  const confirmed = confirm('Yakin ingin keluar?');
  if (!confirmed) return;

  localStorage.removeItem('user');
  localStorage.removeItem('token');
  
  showToast('✅ Berhasil keluar', 'success');
  
  setTimeout(() => {
    window.location.href = 'index.html';
  }, 800);
}

/**
 * Start real-time clock (null-safe)
 */
function startClock() {
  function updateClock() {
    const now = new Date();
    
    const dateOptions = { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    };
    const dateStr = now.toLocaleDateString('id-ID', dateOptions);
    safeSetText('currentDate', dateStr);
    
    const timeStr = now.toTimeString().substring(0, 8);
    safeSetText('currentTime', timeStr);
  }
  
  updateClock();
  setInterval(updateClock, 1000);
}

/**
 * Animate stats numbers (null-safe)
 */
function animateStats() {
  const stats = [
    { id: 'stat-doctors', target: 5 },
    { id: 'stat-patients', target: 24 },
    { id: 'stat-queue', target: 8 },
    { id: 'stat-consultations', target: 156 }
  ];

  stats.forEach(({ id, target }) => {
    const el = document.getElementById(id);
    if (!el) return;

    let current = 0;
    const step = Math.max(1, Math.floor(target / 20));
    const timer = setInterval(() => {
      current += step;
      if (current >= target) {
        el.textContent = target;
        clearInterval(timer);
      } else {
        el.textContent = current;
      }
    }, 40);
  });
}

// ✅ HELPER FUNCTIONS — null-safe & reusable

/**
 * Set text content safely
 */
function safeSetText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

/**
 * Get user initials (handle edge cases)
 */
function getInitials(name) {
  if (!name || typeof name !== 'string') return 'U';
  return name
    .split(' ')
    .map(word => word[0]?.toUpperCase() || '')
    .filter(char => char)
    .join('')
    .substring(0, 2) || 'U';
}

/**
 * Get current greeting based on time
 */
function getCurrentGreeting() {
  const hour = new Date().getHours();
  if (hour < 11) return 'Selamat pagi! ☀️';
  if (hour < 15) return 'Selamat siang! 🌤️';
  if (hour < 18) return 'Selamat sore! 🌅';
  return 'Selamat malam! 🌙';
}

/**
 * Get random health tip
 */
function getHealthTip() {
  const tips = [
    'Minum air putih minimal 8 gelas sehari untuk menjaga metabolisme tubuh.',
    'Tidur yang cukup 7–8 jam per hari penting untuk kesehatan mental dan fisik.',
    'Olahraga ringan 30 menit setiap hari dapat meningkatkan daya tahan tubuh.',
    'Konsumsi buah dan sayur setiap hari untuk memenuhi kebutuhan vitamin.',
    'Cuci tangan dengan sabun secara teratur untuk mencegah penyakit.',
    'Hindari stres berlebihan dengan melakukan aktivitas yang Anda sukai.',
    'Jaga postur tubuh yang baik saat bekerja untuk menghindari nyeri punggung.',
    'Batasi konsumsi gula dan garam untuk menjaga kesehatan jantung.'
  ];
  return tips[Math.floor(Math.random() * tips.length)];
}

/**
 * Show/hide loading overlay
 */
function showLoading(show) {
  const overlay = document.getElementById('loading-overlay');
  if (!overlay) return;

  if (show) {
    overlay.style.display = 'flex';
  } else {
    setTimeout(() => {
      overlay.style.display = 'none';
    }, 300);
  }
}

/**
 * Show toast notification (with auto-create)
 */
function showToast(message, type = 'info') {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }

  toast.textContent = message;
  toast.className = `toast ${type} show`;

  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}