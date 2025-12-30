// api.js — v2.1 (Fixed: Proper token handling, Auth header, Timeout)
const API_BASE = 'http://localhost:3000/api';

async function request(endpoint, options = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 detik

  const url = API_BASE + endpoint;
  
  // ✅ Ambil token dari localStorage
  const token = localStorage.getItem('token');
  
  // ✅ Handle FormData (untuk upload file)
  const isFormData = options.body instanceof FormData;
  const headers = isFormData 
    ? { ...options.headers } // Jangan set Content-Type untuk FormData
    : {
        'Content-Type': 'application/json',
        ...options.headers
      };
  
  // ✅ Tambah token ke header jika ada
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    method: options.method || 'GET',
    headers,
    signal: controller.signal,
    ...options,
    body: isFormData 
      ? options.body 
      : (options.body ? JSON.stringify(options.body) : undefined)
  };

  try {
    const res = await fetch(url, config);
    clearTimeout(timeoutId);

    // ✅ Handle 401 — redirect otomatis
    if (res.status === 401) {
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      if (typeof showToast === 'function') {
        showToast('🔐 Sesi berakhir. Silakan login ulang.', 'error');
      }
      setTimeout(() => {
        if (typeof window !== 'undefined') window.location.href = 'login.html';
      }, 1500);
      throw new Error('Unauthorized');
    }

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      const errorMsg = errorData.error || errorData.message || `HTTP ${res.status}`;
      throw new Error(errorMsg);
    }

    return await res.json();
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      console.error('[API Timeout]', endpoint);
      throw new Error('Request timeout - server tidak merespons');
    }
    console.error('[API Error]', endpoint, err.message);
    throw err;
  }
}

const API = {
  get: (endpoint) => request(endpoint, { method: 'GET' }),
  post: (endpoint, body) => request(endpoint, { method: 'POST', body }),
  put: (endpoint, body) => request(endpoint, { method: 'PUT', body }),
  delete: (endpoint) => request(endpoint, { method: 'DELETE' })
};

// 🔥 ROLE DETECTION HELPERS
const Auth = {
  // Get user from localStorage
  getUser: () => {
    try {
      const user = localStorage.getItem('user');
      return user ? JSON.parse(user) : null;
    } catch (e) {
      console.error('Error parsing user:', e);
      return null;
    }
  },

  // Get user role
  getRole: () => {
    const user = Auth.getUser();
    return user?.role?.toLowerCase() || 'user';
  },

  // Check if user has specific role
  hasRole: (role) => {
    return Auth.getRole() === role.toLowerCase();
  },

  // Check if user is admin
  isAdmin: () => Auth.hasRole('admin'),

  // Check if user is dokter
  isDokter: () => Auth.hasRole('dokter'),

  // Check if user is authenticated
  isAuthenticated: () => {
    return !!localStorage.getItem('token') && !!Auth.getUser();
  },

  // Get token
  getToken: () => localStorage.getItem('token'),

  // Logout
  logout: () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    if (typeof window !== 'undefined') {
      window.location.href = 'login.html';
    }
  }
};

// ✅ Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { API, Auth };
} else if (typeof window !== 'undefined') {
  window.API = API;
  window.Auth = Auth;
}