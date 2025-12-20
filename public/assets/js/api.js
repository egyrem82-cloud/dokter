// api.js — v2.0 (Fix Timeout, 401, Browser Global)
const API_BASE = 'http://localhost:3000/api';

async function request(endpoint, options = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 detik

  const url = API_BASE + endpoint;
  const config = {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    signal: controller.signal,
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined
  };

  try {
    const res = await fetch(url, config);
    clearTimeout(timeoutId);

    // ✅ Handle 401 — redirect otomatis
    if (res.status === 401) {
      localStorage.clear();
      if (typeof showToast === 'function') {
        showToast('🔐 Sesi berakhir. Silakan login ulang.', 'error');
      }
      setTimeout(() => {
        if (typeof window !== 'undefined') window.location.href = 'login.html';
      }, 2500);
      throw new Error('Unauthorized');
    }

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP ${res.status}`);
    }

    return await res.json();
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      console.error('[API Timeout]', endpoint);
      throw new Error('Request timeout');
    }
    console.error('[API Error]', endpoint, err.message);
    throw err;
  }
}

const API = {
  get: (endpoint) => request(endpoint, { method: 'GET' }),
  post: (endpoint, body) => request(endpoint, { method: 'POST', body })
};

// ✅ Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = API;
} else if (typeof window !== 'undefined') {
  window.API = API;
}