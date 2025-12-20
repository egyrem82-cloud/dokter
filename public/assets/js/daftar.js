// ===== DAFTAR.JS - Logic untuk Halaman Register =====

document.addEventListener('DOMContentLoaded', () => {
  const registerForm = document.getElementById('registerForm');
  if (!registerForm) return;

  registerForm.addEventListener('submit', handleRegister);
  
  // Real-time validation
  setupRealtimeValidation();
});

/**
 * Handle form submit register
 */
async function handleRegister(e) {
  e.preventDefault();

  const data = {
    nama_lengkap: document.getElementById('nama_lengkap').value.trim(),
    email: document.getElementById('email').value.trim(),
    no_hp: document.getElementById('no_hp').value.trim(),
    alamat: document.getElementById('alamat').value.trim(),
    password: document.getElementById('password').value
  };

  // Validasi frontend
  const validationError = validateRegisterData(data);
  if (validationError) {
    return showToast(validationError, 'error');
  }

  // Check terms agreement
  const agreeTerms = document.getElementById('agreeTerms');
  if (!agreeTerms.checked) {
    return showToast('❌ Anda harus menyetujui syarat & ketentuan', 'error');
  }

  try {
    setButtonLoading(true);

    // 🔥 Kirim ke API register
    let response;
    try {
      response = await API.post('/auth/register', data);
    } catch (networkErr) {
      console.warn('⚠️ API gagal, pakai mock:', networkErr);
      
      // ✅ FALLBACK KE MOCK (simpan ke localStorage)
      const mockUser = {
        id: Date.now(),
        nama_lengkap: data.nama_lengkap,
        email: data.email,
        no_hp: data.no_hp,
        alamat: data.alamat,
        role: 'user',
        created_at: new Date().toISOString()
      };
      
      localStorage.setItem('user', JSON.stringify(mockUser));
      localStorage.setItem('token', `mock-token-${Date.now()}`);
      
      showToast('✅ Registrasi berhasil (mode demo)!', 'success');
      
      // Redirect setelah delay
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 1500);
      return;
    }

    // ✅ Jika API berhasil
    if (response.user && response.token) {
      localStorage.setItem('user', JSON.stringify(response.user));
      localStorage.setItem('token', response.token);
      
      showToast('✅ Registrasi berhasil! Selamat datang!', 'success');
      
      // Redirect ke dashboard
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 1500);
    } else {
      throw new Error('Response tidak valid dari server');
    }

  } catch (err) {
    console.error('❌ Register error:', err);
    const msg = err?.response?.error || err.message || 'Gagal mendaftar. Coba lagi.';
    showToast(`❌ ${msg}`, 'error');
  } finally {
    setButtonLoading(false);
  }
}

/**
 * Validasi data register
 */
function validateRegisterData(data) {
  // Nama lengkap
  if (!data.nama_lengkap) {
    return '❌ Nama lengkap wajib diisi';
  }
  if (data.nama_lengkap.length < 3) {
    return '❌ Nama lengkap minimal 3 karakter';
  }

  // Email
  if (!data.email) {
    return '❌ Email wajib diisi';
  }
  if (!isValidEmail(data.email)) {
    return '❌ Format email tidak valid';
  }

  // No HP
  if (!data.no_hp) {
    return '❌ Nomor HP wajib diisi';
  }
  if (!isValidPhone(data.no_hp)) {
    return '❌ Format nomor HP tidak valid (gunakan 08xx atau 62xxx)';
  }

  // Alamat
  if (!data.alamat) {
    return '❌ Alamat wajib diisi';
  }
  if (data.alamat.length < 10) {
    return '❌ Alamat terlalu singkat (minimal 10 karakter)';
  }

  // Password
  if (!data.password) {
    return '❌ Kata sandi wajib diisi';
  }
  if (data.password.length < 6) {
    return '❌ Kata sandi minimal 6 karakter';
  }

  return null; // Valid
}

/**
 * Setup real-time validation
 */
function setupRealtimeValidation() {
  const emailInput = document.getElementById('email');
  const phoneInput = document.getElementById('no_hp');
  const passwordInput = document.getElementById('password');

  // Email validation
  emailInput?.addEventListener('blur', () => {
    const email = emailInput.value.trim();
    if (email && !isValidEmail(email)) {
      showInputError(emailInput, 'Format email tidak valid');
    } else {
      clearInputError(emailInput);
    }
  });

  // Phone validation
  phoneInput?.addEventListener('blur', () => {
    const phone = phoneInput.value.trim();
    if (phone && !isValidPhone(phone)) {
      showInputError(phoneInput, 'Format nomor HP tidak valid');
    } else {
      clearInputError(phoneInput);
    }
  });

  // Password strength indicator
  passwordInput?.addEventListener('input', () => {
    const password = passwordInput.value;
    updatePasswordStrength(password);
  });
}

/**
 * Update password strength indicator
 */
function updatePasswordStrength(password) {
  const hint = document.querySelector('.form-hint');
  if (!hint) return;

  if (password.length === 0) {
    hint.textContent = 'Gunakan minimal 6 karakter untuk keamanan';
    hint.style.color = '#64748b';
  } else if (password.length < 6) {
    hint.textContent = '⚠️ Kata sandi terlalu lemah';
    hint.style.color = '#ef4444';
  } else if (password.length < 8) {
    hint.textContent = '✓ Kata sandi cukup kuat';
    hint.style.color = '#f59e0b';
  } else {
    hint.textContent = '✓ Kata sandi kuat!';
    hint.style.color = '#10b981';
  }
}

/**
 * Show input error
 */
function showInputError(input, message) {
  input.style.borderColor = '#ef4444';
  
  // Remove existing error
  const existingError = input.parentElement.querySelector('.input-error');
  if (existingError) existingError.remove();
  
  // Add new error message
  const errorEl = document.createElement('small');
  errorEl.className = 'input-error';
  errorEl.textContent = message;
  errorEl.style.color = '#ef4444';
  errorEl.style.fontSize = '0.85rem';
  errorEl.style.marginTop = '0.25rem';
  errorEl.style.display = 'block';
  
  input.parentElement.appendChild(errorEl);
}

/**
 * Clear input error
 */
function clearInputError(input) {
  input.style.borderColor = '';
  const error = input.parentElement.querySelector('.input-error');
  if (error) error.remove();
}

/**
 * Validate email format
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate phone format (Indonesia)
 */
function isValidPhone(phone) {
  // Accept: 08xxx, +628xxx, 628xxx
  const phoneRegex = /^(\+?62|0)8[0-9]{8,11}$/;
  return phoneRegex.test(phone.replace(/[\s-]/g, ''));
}

/**
 * Set button loading state
 */
function setButtonLoading(isLoading) {
  const btn = document.querySelector('.btn-primary');
  const btnText = btn?.querySelector('.btn-text');
  const btnLoader = btn?.querySelector('.btn-loader');
  
  if (!btn) return;
  
  btn.disabled = isLoading;
  
  if (isLoading) {
    btnText.style.display = 'none';
    btnLoader.style.display = 'flex';
  } else {
    btnText.style.display = 'block';
    btnLoader.style.display = 'none';
  }
}

/**
 * Show toast notification
 */
function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  
  // Add icon based on type
  const icons = {
    success: '✅',
    error: '❌',
    warning: '⚠️',
    info: 'ℹ️'
  };
  
  const icon = icons[type] || '';
  toast.textContent = `${icon} ${message.replace(/^[✅❌⚠️ℹ️]\s*/, '')}`;
  toast.className = `toast ${type} show`;
  
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

/**
 * Format phone number (optional, untuk display)
 */
function formatPhoneNumber(phone) {
  // Remove all non-digits
  const cleaned = phone.replace(/\D/g, '');
  
  // Format: 0812-3456-7890
  if (cleaned.startsWith('0') && cleaned.length >= 11) {
    return cleaned.replace(/(\d{4})(\d{4})(\d{4})/, '$1-$2-$3');
  }
  
  return phone;
}