// auth.js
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

    // Simpan ke localStorage
    localStorage.setItem('user', JSON.stringify(response.user));
    localStorage.setItem('token', response.token);

    showToast('✅ Login berhasil!', 'success');

    // Redirect ke dashboard
    setTimeout(() => {
      window.location.href = 'dashboard.html';
    }, 800);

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

// Helper: toast notifikasi
function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = `toast ${type} show`;
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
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
  const pagesThatRequireAuth = ['dashboard.html', 'chat-dokter.html'];
  const currentPage = window.location.pathname.split('/').pop();

  if (pagesThatRequireAuth.includes(currentPage)) {
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user) {
      showToast('🔐 Silakan login dulu', 'error');
      setTimeout(() => {
        window.location.href = 'login.html';
      }, 1500);
    }
  }
}

// Export untuk dipakai di halaman lain
window.handleLogin = handleLogin;
window.showToast = showToast;