// auth.js - v2.1
document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }

  // Cek apakah sudah login — redirect ke dashboard
  checkAuthAndRedirect();
});

async function handleLogin(e) {
  e.preventDefault();
  const identifier = document.getElementById('identifier').value.trim();
  const password = document.getElementById('password').value;

  if (!identifier || !password) {
    showToast('❌ Email/username dan password wajib diisi', 'error');
    return;
  }

  try {
    showLoading(true);

    // 🔥 Kirim ke API Node.js
    const response = await API.post('/auth/login', {
      identifier, // bisa email atau username
      password
    });

    console.log('✅ Login response:', response);
    console.log('🔐 Token length:', response.token?.length);
    console.log('👤 User:', response.user);

    // Simpan ke localStorage
    localStorage.setItem('user', JSON.stringify(response.user));
    localStorage.setItem('token', response.token);

    console.log('💾 Stored in localStorage - Token:', localStorage.getItem('token')?.substring(0, 20));
    console.log('💾 Stored in localStorage - User:', localStorage.getItem('user'));

    showToast('✅ Login berhasil!', 'success');

    // Redirect ke dashboard
    setTimeout(() => {
      window.location.href = 'dashboard.html';
    }, 1500);

  } catch (err) {
    console.error('Login error:', err);
    let message = '❌ Username/email atau password salah';
    if (err.message.includes('404')) message = '❌ Akun tidak ditemukan';
    if (err.message.includes('401')) message = '❌ Password salah';
    showToast(message, 'error');
  } finally {
    showLoading(false);
  }
}

// Helper: toast notifikasi dengan gaya yang lebih baik
function showToast(message, type = 'info') {
  const existing = document.getElementById('toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.id = 'toast';
  toast.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 1rem 1.5rem;
    background: ${type === 'error' ? '#fee2e2' : type === 'success' ? '#dcfce7' : '#dbeafe'};
    color: ${type === 'error' ? '#b91c1c' : type === 'success' ? '#166534' : '#1d4ed8'};
    border-radius: 8px;
    box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    z-index: 9999;
    font-weight: 500;
    animation: slideInDown 0.3s ease;
  `;
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => {
    if (toast.parentElement) {
      toast.remove();
    }
  }, 3500);
}

// Helper: loading state
function showLoading(isLoading) {
  const btn = document.querySelector('.btn-primary');
  if (btn) {
    btn.disabled = isLoading;
    btn.textContent = isLoading ? 'Memproses...' : 'Masuk';
  }
}

// Cek auth & redirect otomatis
function checkAuthAndRedirect() {
  const pagesThatRequireAuth = ['dashboard.html', 'chat-dokter.html', 'antrean.html', 'riwayat-antrean.html'];
  const currentPage = window.location.pathname.split('/').pop() || '';

  if (pagesThatRequireAuth.includes(currentPage)) {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    
    // Jika tidak ada token atau user, redirect ke login
    if (!token || !user.id) {
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      window.location.href = 'login.html';
      return;
    }
  }
}

// Export untuk dipakai di halaman lain
window.handleLogin = handleLogin;
window.showToast = showToast;