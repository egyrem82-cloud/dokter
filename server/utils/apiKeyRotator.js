// server/utils/apiKeyRotator.js — ✅ FIXED for production
require('dotenv').config();

const GEMINI_API_KEYS = (process.env.GEMINI_API_KEYS || '')
  .split(',')
  .map(k => k.trim())
  .filter(k => k && k.startsWith('AIza'));

// ✅ HANYA MODEL YANG BENAR-BENAR ADA DI FREE TIER (17 Des 2025)
const MODEL_LIMITS = {
  'gemini-2.5-flash-lite': 1500  // ✅ satu-satunya model free tier yang stabil di v1
};

class ApiKeyRotator {
  constructor(keys) {
    this.keys = keys;
    this.failedKeys = new Set();
    this.modelCounters = new Map();
    Object.keys(MODEL_LIMITS).forEach(model => {
      this.modelCounters.set(model, { count: 0, limit: MODEL_LIMITS[model] });
    });
    this._scheduleDailyReset();
  }

  getNextKey(model = 'gemini-2.5-flash-lite') {
    const counter = this.modelCounters.get(model);
    if (!counter || counter.count >= counter.limit) {
      console.warn(`🚨 ${model}: RPD habis (${counter?.count || 0}/${counter?.limit || 0})`);
      return null;
    }

    const activeKeys = this.keys.filter(k => !this.failedKeys.has(k));
    if (activeKeys.length === 0) {
      this.failedKeys.clear();
      console.log('🔄 Reset failed keys');
      return null;
    }

    const key = activeKeys[0];
    counter.count++;
    console.log(`🔑 ${model} | RPD: ${counter.count}/${counter.limit} | Key: ${key.substring(0,8)}...`);
    return key;
  }

  markFailed(key) {
    this.failedKeys.add(key);
    console.warn(`⚠️ Key failed: ${key.substring(0,8)}...`);
  }

  _scheduleDailyReset() {
    // ✅ 08:00 UTC = 15:00 WIB (PST, winter) — benar untuk Des–Feb
    const now = new Date();
    let reset = new Date(now);
    reset.setUTCHours(8, 0, 0, 0); // 08:00 UTC
    if (reset <= now) reset.setDate(reset.getDate() + 1);

    setTimeout(() => {
      this.modelCounters.forEach(c => c.count = 0);
      this.failedKeys.clear();
      console.log('🔄 RPD & failed keys reset');
      this._scheduleDailyReset();
    }, reset - now);

    console.log(`⏰ Next RPD reset: ${reset.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} (WIB)`);
  }

  getStatus() {
    const status = {};
    this.modelCounters.forEach((v, k) => {
      status[k] = { used: v.count, limit: v.limit, remaining: v.limit - v.count };
    });
    return status;
  }
}

module.exports = new ApiKeyRotator(GEMINI_API_KEYS);