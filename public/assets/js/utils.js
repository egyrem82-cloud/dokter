// public/assets/js/utils.js - Helper functions for frontend

/**
 * Show toast notification
 * @param {string} message - Message to display
 * @param {string} type - 'success', 'error', 'warning', 'info'
 */
function showToast(message, type = 'info') {
  // Add styles for toast animations if not already added
  if (!document.getElementById('toast-styles')) {
    const style = document.createElement('style');
    style.id = 'toast-styles';
    style.textContent = `
      @keyframes slideInDown {
        from {
          opacity: 0;
          transform: translateY(-20px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }
      @keyframes slideOutUp {
        from {
          opacity: 1;
          transform: translateY(0);
        }
        to {
          opacity: 0;
          transform: translateY(-20px);
        }
      }
    `;
    document.head.appendChild(style);
  }

  const existing = document.getElementById('toast-container');
  if (existing) {
    const newToast = document.createElement('div');
    newToast.style.cssText = `
      padding: 1rem 1.5rem;
      background: ${type === 'error' ? '#fee2e2' : type === 'success' ? '#dcfce7' : type === 'warning' ? '#fef3c7' : '#dbeafe'};
      color: ${type === 'error' ? '#b91c1c' : type === 'success' ? '#166534' : type === 'warning' ? '#92400e' : '#1d4ed8'};
      border-radius: 8px;
      margin-bottom: 0.5rem;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      font-weight: 500;
      animation: slideInDown 0.3s ease;
    `;
    newToast.textContent = message;
    existing.appendChild(newToast);
    
    setTimeout(() => {
      newToast.style.animation = 'slideOutUp 0.3s ease';
      setTimeout(() => newToast.remove(), 300);
    }, 3500);
  } else {
    const container = document.createElement('div');
    container.id = 'toast-container';
    container.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 9999;
      max-width: 400px;
    `;
    document.body.appendChild(container);
    showToast(message, type); // Rekursi untuk add toast ke container
  }
}

/**
 * Format date to Indonesian locale
 * @param {string|Date} dateStr
 * @returns {string}
 */
function formatTime(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit'
  }) + ' • ' + d.toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  });
}

/**
 * Format date short
 * @param {string|Date} dateStr
 * @returns {string}
 */
function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

/**
 * Get jenis label
 * @param {string} jenis
 * @returns {string}
 */
function getJenisLabel(jenis) {
  const map = { 
    umum: 'Umum', 
    gigi: 'Gigi', 
    imunisasi: 'Imunisasi' 
  };
  return map[jenis] || jenis;
}

/**
 * Validate phone number (Indonesia format)
 * @param {string} phone
 * @returns {boolean}
 */
function isValidPhoneNumber(phone) {
  const clean = phone.replace(/\D/g, '');
  return /^08[0-9]{8,11}$/.test(clean);
}

/**
 * Validate email
 * @param {string} email
 * @returns {boolean}
 */
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Escape HTML to prevent XSS
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/**
 * Get user from localStorage
 * @returns {object}
 */
function getUser() {
  try {
    return JSON.parse(localStorage.getItem('user') || '{}');
  } catch {
    return {};
  }
}

/**
 * Get token from localStorage
 * @returns {string|null}
 */
function getToken() {
  return localStorage.getItem('token');
}

/**
 * Check if user is authenticated
 * @returns {boolean}
 */
function isAuthenticated() {
  const token = getToken();
  const user = getUser();
  return !!(token && user && user.id);
}

/**
 * Logout user
 */
function logout() {
  localStorage.removeItem('user');
  localStorage.removeItem('token');
  window.location.href = 'login.html';
}

/**
 * Debounce function
 * @param {function} func
 * @param {number} wait
 * @returns {function}
 */
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Sleep/delay
 * @param {number} ms
 * @returns {Promise}
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Export untuk dipakai di halaman lain
if (typeof window !== 'undefined') {
  window.showToast = showToast;
  window.formatTime = formatTime;
  window.formatDate = formatDate;
  window.getJenisLabel = getJenisLabel;
  window.isValidPhoneNumber = isValidPhoneNumber;
  window.isValidEmail = isValidEmail;
  window.escapeHtml = escapeHtml;
  window.getUser = getUser;
  window.getToken = getToken;
  window.isAuthenticated = isAuthenticated;
  window.logout = logout;
  window.debounce = debounce;
  window.sleep = sleep;
}
