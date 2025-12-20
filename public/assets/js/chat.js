// assets/js/chat.js
document.addEventListener('DOMContentLoaded', initChat);

let messages = [];
const API_BASE = 'http://localhost:3000/api'; // Ganti ke Render URL pas deploy
const MIN_DELAY_MS = 3000;

function initChat() {
  const user = JSON.parse(localStorage.getItem('user'));
  if (!user || user.role !== 'user') {
    setTimeout(() => window.location.href = 'login.html', 1500);
    return;
  }

  const urlParams = new URLSearchParams(window.location.search);
  const doctorId = parseInt(urlParams.get('doctor')) || 2;
  window.currentDoctorId = doctorId;
  const chatKey = `chat_${doctorId}`;
  messages = JSON.parse(localStorage.getItem(chatKey)) || [];

  if (messages.length === 0) {
    const greeting = getDoctorGreeting(doctorId);
    messages.push({
      id: Date.now(),
      text: greeting,
      sender: 'doctor',
      time: getCurrentTime()
    });
    saveMessages();
  }

  renderMessages();
  setupEventListeners();
}

function setupEventListeners() {
  document.getElementById('chatForm')?.addEventListener('submit', sendMessage);
  document.getElementById('logoutBtn')?.addEventListener('click', handleLogout);
  document.getElementById('clearChat')?.addEventListener('click', clearChat);
}

function getDoctorGreeting(doctorId) {
  const greetings = {
    1: "Assalamu’alaikum, saya dr. Sad Omega. Ada yang bisa saya bantu?",
    2: "Selamat pagi/siang/sore. Saya dr. Haryo, siap membantu triase awal Anda.",
    3: "Halo, saya dr. Reny. Silakan ceritakan keluhan Anda.",
    4: "Permisi, saya dr. Debora. Ada yang ingin didiskusikan?",
    5: "Halo, saya drg. Sella. Ada keluhan gigi atau mulut?"
  };
  return greetings[doctorId] || "Halo, saya dokter klinik. Ada yang bisa saya bantu?";
}

async function sendMessage(e) {
  e.preventDefault();
  const input = document.getElementById('messageInput');
  const text = input.value.trim();
  if (!text) return;

  const doctorId = window.currentDoctorId || 2;
  const lastReq = parseInt(localStorage.getItem('lastChat') || '0');

  if (Date.now() - lastReq < MIN_DELAY_MS) return;

  localStorage.setItem('lastChat', Date.now().toString());
  input.disabled = true;

  messages.push({
    id: Date.now(),
    text,
    sender: 'user',
    time: getCurrentTime()
  });

  renderMessages();
  saveMessages();

  showTyping(true);

  try {
    const res = await fetch(`${API_BASE}/chat/send`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({ message: text, doctorId })
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const data = await res.json();
    messages.push({
      id: Date.now() + 1,
      text: data.reply,
      sender: 'doctor',
      time: getCurrentTime()
    });

    renderMessages();
    saveMessages();

  } catch (err) {
    const fallback = getFallbackReply(window.currentDoctorId, text);
    messages.push({
      id: Date.now() + 2,
      text: fallback,
      sender: 'doctor',
      time: getCurrentTime()
    });

    renderMessages();
    saveMessages();
  } finally {
    input.value = '';
    input.disabled = false;
    showTyping(false);
  }
}

function getFallbackReply(doctorId, msg = '') {
  const lower = msg.toLowerCase();
  if (lower.includes('gigi') || doctorId === 5)
    return "Untuk keluhan gigi: hindari makanan manis & keras. Segera periksa ke klinik.";

  if (lower.includes('batuk') || lower.includes('demam'))
    return "Demam/batuk >3 hari? Istirahat, paracetamol, air hangat. Jika sesak, ke klinik.";

  return "Terima kasih. Untuk diagnosis akurat, silakan ke Klinik Asy-Syifa Husada.";
}

function saveMessages() {
  const doctorId = window.currentDoctorId || 2;
  const key = `chat_${doctorId}`;
  try {
    localStorage.setItem(key, JSON.stringify(messages));
  } catch (e) {
    Object.keys(localStorage)
      .filter(k => k.startsWith('chat_'))
      .sort()
      .slice(0, -5)
      .forEach(k => localStorage.removeItem(k));
  }
}

function renderMessages() {
  const el = document.getElementById('chat-messages');
  if (!el) return;

  const isAtBottom = el.scrollHeight - el.scrollTop <= el.clientHeight + 10;

  el.innerHTML = messages.map(m => `
    <div class="message ${m.sender === 'user' ? 'sent' : 'received'}">
      <div class="message-content">${escapeHtml(m.text)}</div>
      <div class="message-time">${m.time}</div>
    </div>
  `).join('');

  if (isAtBottom) {
    requestAnimationFrame(() => {
      setTimeout(() => el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }), 30);
    });
  }
}

function clearChat() {
  if (!confirm('Hapus riwayat chat dengan dokter ini?')) return;
  messages = [];
  saveMessages();
  const greeting = getDoctorGreeting(window.currentDoctorId);
  messages.push({
    id: Date.now(),
    text: greeting,
    sender: 'doctor',
    time: getCurrentTime()
  });
  renderMessages();
  saveMessages();
}

function handleLogout() {
  localStorage.removeItem('user');
  localStorage.removeItem('token');
  Object.keys(localStorage).filter(k => k.startsWith('chat_')).forEach(k => localStorage.removeItem(k));
  setTimeout(() => window.location.href = 'index.html', 800);
}

function showTyping(show) {
  const el = document.getElementById('typingIndicator');
  if (el) el.style.display = show ? 'flex' : 'none';
  if (show) {
    const chatEl = document.getElementById('chat-messages');
    if (chatEl) {
      requestAnimationFrame(() => {
        chatEl.scrollTo({ top: chatEl.scrollHeight, behavior: 'smooth' });
      });
    }
  }
}

function escapeHtml(s) {
  if (typeof s !== 'string') return '';
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function getCurrentTime() {
  return new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}