const STORAGE = {
  chats: 'omnichat.chats.v1',
  settings: 'omnichat.settings.v1',
  savedKey: 'omnichat.apiKey.v1',
  sessionKey: 'omnichat.sessionKey.v1',
};
const DEFAULT_URL = 'http://localhost:20128/v1';
const START_COMMAND = 'OMNIROUTE_SERVER_HOST=127.0.0.1 npx -y omniroute@latest';
const SETUP_COMMAND = [
  'pkg update && pkg upgrade -y',
  'pkg install -y nodejs python build-essential git',
  'node --version',
  START_COMMAND,
].join('\n');
const $ = (selector) => document.querySelector(selector);
const ui = {
  history: $('#chatHistory'),
  sidebar: $('#sidebar'),
  scrim: $('#drawerScrim'),
  messages: $('#messages'),
  welcome: $('#welcomePanel'),
  area: $('#conversationArea'),
  title: $('#conversationTitle'),
  input: $('#messageInput'),
  form: $('#composerForm'),
  send: $('#sendButton'),
  modelStatus: $('#modelStatus'),
  copyStartCommand: $('#copyStartCommand'),
  copySetupCommands: $('#copySetupCommands'),
  dialog: $('#settingsDialog'),
  settingsForm: $('#settingsForm'),
  baseUrl: $('#baseUrlInput'),
  apiKey: $('#apiKeyInput'),
  rememberKey: $('#rememberKey'),
  settingsError: $('#settingsError'),
  connect: $('#saveSettingsButton'),
  test: $('#testConnectionButton'),
  refreshApp: $('#refreshApp'),
  toast: $('#toast'),
};

function readJson(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}
function makeId() {
  return globalThis.crypto?.randomUUID?.() ?? `chat-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
let chats = readJson(STORAGE.chats, []);
if (!Array.isArray(chats)) chats = [];
chats = chats.filter((chat) => chat && typeof chat.id === 'string' && Array.isArray(chat.messages));
let settings = readJson(STORAGE.settings, { baseUrl: DEFAULT_URL });
let activeChatId = null;
let models = [];
let selectedModel = '';
let controller = null;
let toastTimer = 0;
const APP_VERSION_KEY = 'omnichat.appVersion.v1';
const APP_DRAFT_KEY = 'omnichat.pendingDraft.v1';
const APP_UPDATE_PROBES = ['./index.html', './src/main.js', './src/styles.css', './manifest.webmanifest', './service-worker.js'];
let appUpdateCheckInProgress = false;
let appReloadPending = false;
let appReloadStarted = false;
let serviceWorkerRegistration = null;
let pageWasControlled = Boolean('serviceWorker' in navigator && navigator.serviceWorker.controller);

function saveDraftBeforeReload() {
  try {
    if (ui.input.value) sessionStorage.setItem(APP_DRAFT_KEY, ui.input.value);
    else sessionStorage.removeItem(APP_DRAFT_KEY);
  } catch {}
}
function requestAppReload() {
  if (controller) {
    if (!appReloadPending) showToast('Pembaruan siap. OmniChat akan dimuat ulang setelah balasan selesai.');
    appReloadPending = true;
    return;
  }
  if (appReloadStarted) return;
  appReloadStarted = true;
  saveDraftBeforeReload();
  window.location.reload();
}
async function checkPublishedAppUpdate() {
  if (appUpdateCheckInProgress || !navigator.onLine || document.visibilityState !== 'visible') return;
  appUpdateCheckInProgress = true;
  try {
    const versionParts = await Promise.all(APP_UPDATE_PROBES.map(async (path, index) => {
      const probe = new URL(path, window.location.href);
      probe.searchParams.set('__omnichat_update_check', `${Date.now()}-${index}`);
      const response = await fetch(probe, { method: 'HEAD', cache: 'no-store' });
      if (!response.ok) return '';
      const etag = response.headers.get('etag') || '';
      const modified = response.headers.get('last-modified') || '';
      return etag || modified ? `${path}:${etag}:${modified}` : '';
    }));
    if (versionParts.some((part) => !part)) return;
    const latestVersion = versionParts.join('|');
    let previousVersion = '';
    try { previousVersion = localStorage.getItem(APP_VERSION_KEY) || ''; } catch {}
    try { localStorage.setItem(APP_VERSION_KEY, latestVersion); } catch {}
    if (previousVersion && previousVersion !== latestVersion) requestAppReload();
  } catch {
    // Offline or a temporary HEAD failure: keep using the cached app shell.
  } finally {
    appUpdateCheckInProgress = false;
  }
}
function checkForAppUpdates() {
  if (document.visibilityState !== 'visible') return;
  serviceWorkerRegistration?.update().catch(() => {});
  checkPublishedAppUpdate();
}
function setupAppUpdates() {
  window.addEventListener('focus', checkForAppUpdates);
  window.addEventListener('online', checkForAppUpdates);
  document.addEventListener('visibilitychange', checkForAppUpdates);
  window.setInterval(checkForAppUpdates, 60_000);

  if (!('serviceWorker' in navigator)) {
    checkPublishedAppUpdate();
    return;
  }

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!pageWasControlled) {
      pageWasControlled = true;
      return;
    }
    requestAppReload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js', { updateViaCache: 'none' })
      .then((registration) => {
        serviceWorkerRegistration = registration;
        checkForAppUpdates();
      })
      .catch(() => checkPublishedAppUpdate());
  }, { once: true });
}

function currentChat() { return chats.find((chat) => chat.id === activeChatId) ?? null; }
function saveChats() {
  try { localStorage.setItem(STORAGE.chats, JSON.stringify(chats)); }
  catch { showToast('Penyimpanan browser penuh. Hapus sebagian riwayat chat.'); }
}
function saveSettings() {
  settings = { baseUrl: normalizeBase(ui.baseUrl.value) };
  try { localStorage.setItem(STORAGE.settings, JSON.stringify(settings)); }
  catch { showToast('Pengaturan tidak dapat disimpan di browser.'); }
}
function normalizeBase(value) {
  let base = String(value || '').trim().replace(/\/+$/, '');
  if (!base) return DEFAULT_URL;
  return base.endsWith('/v1') ? base : `${base}/v1`;
}
function getApiKey() {
  try { return localStorage.getItem(STORAGE.savedKey) || sessionStorage.getItem(STORAGE.sessionKey) || ''; }
  catch { return ''; }
}
function setApiKey(value, remember) {
  try {
    localStorage.removeItem(STORAGE.savedKey);
    sessionStorage.removeItem(STORAGE.sessionKey);
    if (!value) return;
    if (remember) localStorage.setItem(STORAGE.savedKey, value);
    else sessionStorage.setItem(STORAGE.sessionKey, value);
  } catch { showToast('Browser tidak mengizinkan penyimpanan API key.'); }
}
function setConnection(state, label) {
  const dotIds = ['#sidebarStatusDot', '#composerStatusDot', '#modelStatusDot'];
  dotIds.forEach((selector) => {
    const dot = $(selector);
    dot.classList.toggle('connected', state === 'connected');
    dot.classList.toggle('error', state === 'error');
  });
  $('#sidebarStatusText').textContent = label;
  ui.modelStatus.textContent = state === 'connecting' ? 'Menyambungkan…' : label;
  $('#composerStatusText').textContent = state === 'connected' ? `Tersambung · ${label}` : state === 'error' ? label : 'Menghubungkan otomatis…';
}
function showToast(text) {
  ui.toast.textContent = text;
  ui.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ui.toast.classList.remove('show'), 2800);
}
function openSettings() {
  ui.baseUrl.value = settings.baseUrl || DEFAULT_URL;
  ui.apiKey.value = getApiKey();
  ui.rememberKey.checked = Boolean(localStorage.getItem(STORAGE.savedKey));
  ui.settingsError.hidden = true;
  ui.dialog.showModal();
}
function openDrawer() { ui.sidebar.classList.add('open'); ui.scrim.classList.add('visible'); }
function closeDrawer() { ui.sidebar.classList.remove('open'); ui.scrim.classList.remove('visible'); }

function titleFor(chat) {
  const first = chat.messages.find((message) => message.role === 'user')?.content || 'Chat baru';
  return first.replace(/\s+/g, ' ').slice(0, 36) + (first.length > 36 ? '…' : '');
}
function renderHistory() {
  ui.history.replaceChildren();
  const sorted = [...chats].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  if (!sorted.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-history';
    empty.textContent = 'Percakapan yang Anda buat akan muncul di sini.';
    ui.history.append(empty);
    return;
  }
  for (const chat of sorted) {
    const row = document.createElement('div');
    row.className = `history-item${chat.id === activeChatId ? ' active' : ''}`;
    row.setAttribute('role', 'button');
    row.setAttribute('tabindex', '0');
    row.setAttribute('aria-label', titleFor(chat));
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.innerHTML = '<path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8 8 0 0 1-3.5-.8L4 20l1.5-3.5A7.4 7.4 0 0 1 4 12c0-4.2 3.6-7.5 8-7.5s8 2.8 8 7Z"/>';
    const title = document.createElement('span');
    title.className = 'history-title';
    title.textContent = titleFor(chat);
    const remove = document.createElement('button');
    remove.className = 'delete-chat';
    remove.setAttribute('aria-label', 'Hapus percakapan');
    remove.title = 'Hapus percakapan';
    remove.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
    remove.addEventListener('click', (event) => {
      event.stopPropagation();
      chats = chats.filter((item) => item.id !== chat.id);
      if (activeChatId === chat.id) activeChatId = null;
      saveChats(); render();
    });
    row.append(icon, title, remove);
    row.addEventListener('click', () => { activeChatId = chat.id; closeDrawer(); render(); });
    row.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activeChatId = chat.id; closeDrawer(); render(); }
    });
    ui.history.append(row);
  }
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
function formatText(text) {
  const blocks = [];
  let source = String(text || '').replace(/```[^\n]*\n([\s\S]*?)```/g, (_, code) => {
    const token = `@@CODEBLOCK${blocks.length}@@`;
    blocks.push(`<pre><code>${escapeHtml(code.replace(/\n$/, ''))}</code></pre>`);
    return `\n${token}\n`;
  });
  let html = escapeHtml(source);
  html = html.replace(/`([^`\n]+)`/g, '<code>$1</code>');
  html = html.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
  html = html.split('\n').map((line) => {
    const match = line.match(/^@@CODEBLOCK(\d+)@@$/);
    return match ? blocks[Number(match[1])] : line;
  }).join('<br>');
  return html;
}
function createMessageElement(message, index) {
  const article = document.createElement('article');
  article.className = `message ${message.role}`;
  const avatar = document.createElement('div');
  avatar.className = 'message-avatar';
  avatar.textContent = message.role === 'user' ? 'K' : 'O';
  const wrap = document.createElement('div');
  wrap.className = 'message-body-wrap';
  const heading = document.createElement('div');
  heading.className = 'message-heading';
  const name = document.createElement('span');
  name.textContent = message.role === 'user' ? 'Anda' : 'OmniRoute';
  heading.append(name);
  if (message.role === 'assistant' && selectedModel) {
    const model = document.createElement('span');
    model.className = 'message-model';
    model.textContent = selectedModel;
    heading.append(model);
  }
  const content = document.createElement('div');
  content.className = 'message-content';
  if (message.role === 'assistant') content.innerHTML = formatText(message.content);
  else content.textContent = message.content;
  if (message.streaming && !message.content) {
    content.innerHTML = '<span class="typing-indicator" aria-label="Sedang mengetik"><i></i><i></i><i></i></span>';
  }
  wrap.append(heading, content);
  if (message.role === 'assistant' && message.content) {
    const actions = document.createElement('div');
    actions.className = 'message-actions';
    const copy = document.createElement('button');
    copy.className = 'message-action';
    copy.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></svg><span>Salin</span>';
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(message.content); showToast('Balasan disalin.'); }
      catch { showToast('Tidak dapat menyalin di browser ini.'); }
    });
    actions.append(copy);
    wrap.append(actions);
  }
  article.append(avatar, wrap);
  article.dataset.index = String(index);
  return article;
}
function renderConversation() {
  const chat = currentChat();
  const hasMessages = Boolean(chat?.messages.length);
  ui.welcome.hidden = hasMessages;
  ui.messages.hidden = !hasMessages;
  ui.messages.replaceChildren();
  if (chat) chat.messages.forEach((message, index) => ui.messages.append(createMessageElement(message, index)));
  ui.title.textContent = chat ? titleFor(chat) : 'Chat baru';
  if (hasMessages) requestAnimationFrame(() => { ui.area.scrollTop = ui.area.scrollHeight; });
}
function render() { renderHistory(); renderConversation(); }
function startNewChat() { activeChatId = null; closeDrawer(); render(); ui.input.focus(); }

function requireBase() {
  const base = normalizeBase(settings.baseUrl || DEFAULT_URL);
  if (!/^https?:\/\//i.test(base)) throw new Error('Alamat API harus dimulai dengan http:// atau https://.');
  return base;
}
function authHeaders() {
  const headers = { Accept: 'application/json' };
  const key = getApiKey().trim();
  if (key) headers.Authorization = `Bearer ${key}`;
  return headers;
}
async function fetchModels({ showError = true } = {}) {
  ui.settingsError.hidden = true;
  selectedModel = '';
  setConnection('connecting', 'Menyambungkan…');
  try {
    const response = await fetch(`${requireBase()}/models`, { headers: authHeaders() });
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 240);
      throw new Error(response.status === 401 ? 'API key ditolak. Periksa key Endpoint OmniRoute Anda.' : `Server merespons ${response.status}${detail ? `: ${detail}` : ''}`);
    }
    const data = await response.json();
    const list = Array.isArray(data?.data) ? data.data : Array.isArray(data?.models) ? data.models : [];
    models = list.map((item) => typeof item === 'string' ? item : item?.id || item?.name)
      .filter((id) => typeof id === 'string').map((id) => id.trim()).filter(Boolean);
    selectedModel = models[0] || '';
    saveSettings();
    setConnection('connected', selectedModel ? `Otomatis · ${selectedModel}` : 'Server aktif · tanpa model');
    if (showError) showToast(selectedModel ? `Tersambung. Model otomatis: ${selectedModel}.` : 'Server aktif, tetapi belum ada model. Aktifkan provider di dashboard OmniRoute.');
    return true;
  } catch (error) {
    const message = explainNetworkError(error);
    models = [];
    selectedModel = '';
    setConnection('error', 'Koneksi gagal');
    if (showError) ui.settingsError.textContent = message;
    ui.settingsError.hidden = !showError;
    return false;
  }
}
function explainNetworkError(error) {
  if (error?.name === 'TypeError') return 'Tidak dapat menjangkau API. Pastikan OmniRoute aktif di Termux. Jika pesannya CORS, izinkan origin https://shopppit1-tech.github.io pada Security → CORS Allowed Origins.';
  return error?.message || 'Koneksi gagal. Periksa URL server dan API key.';
}
async function testConnection() {
  saveSettings();
  setApiKey(ui.apiKey.value.trim(), ui.rememberKey.checked);
  ui.test.disabled = true;
  ui.test.textContent = 'Menguji…';
  await fetchModels();
  ui.test.disabled = false;
  ui.test.textContent = 'Tes koneksi';
}
async function saveAndConnect(event) {
  event.preventDefault();
  const url = ui.baseUrl.value.trim();
  if (!url) { ui.settingsError.textContent = 'Masukkan alamat API OmniRoute.'; ui.settingsError.hidden = false; return; }
  try { new URL(normalizeBase(url)); }
  catch { ui.settingsError.textContent = 'Alamat API tidak valid.'; ui.settingsError.hidden = false; return; }
  saveSettings();
  setApiKey(ui.apiKey.value.trim(), ui.rememberKey.checked);
  ui.connect.disabled = true;
  ui.connect.querySelector('span').textContent = 'Menyambungkan…';
  const ok = await fetchModels();
  ui.connect.disabled = false;
  ui.connect.querySelector('span').textContent = 'Simpan & sambungkan';
  if (ok) ui.dialog.close();
}

function ensureChat() {
  let chat = currentChat();
  if (!chat) {
    chat = { id: makeId(), messages: [], createdAt: Date.now(), updatedAt: Date.now() };
    chats.push(chat);
    activeChatId = chat.id;
  }
  return chat;
}
function setBusy(busy) {
  if (busy) {
    ui.send.classList.add('stop-mode');
    ui.send.title = 'Hentikan jawaban';
    ui.send.setAttribute('aria-label', 'Hentikan jawaban');
    ui.send.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2"/></svg>';
  } else {
    ui.send.classList.remove('stop-mode');
    ui.send.title = 'Kirim pesan';
    ui.send.setAttribute('aria-label', 'Kirim pesan');
    ui.send.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" /></svg>';
  }
}
function readDelta(json) {
  const choice = json?.choices?.[0];
  const value = choice?.delta?.content ?? choice?.message?.content ?? '';
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map((part) => part?.text || '').join('');
  return '';
}
async function consumeStream(response, onText) {
  if (!response.body?.getReader) {
    const json = await response.json();
    const value = json?.choices?.[0]?.message?.content || '';
    onText(typeof value === 'string' ? value : '');
    return;
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let done = false;
  const parseLine = (line) => {
    if (!line.startsWith('data:')) return;
    const payload = line.slice(5).trim();
    if (!payload || payload === '[DONE]') return;
    try { const text = readDelta(JSON.parse(payload)); if (text) onText(text); }
    catch { /* Abaikan event SSE non-JSON seperti komentar keepalive. */ }
  };
  while (!done) {
    const result = await reader.read();
    done = result.done;
    buffer += decoder.decode(result.value || new Uint8Array(), { stream: !done });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() || '';
    lines.forEach(parseLine);
  }
  if (buffer) parseLine(buffer);
}
async function submitMessage(event) {
  event?.preventDefault();
  if (controller) { controller.abort(); return; }
  const text = ui.input.value.trim();
  if (!text) return;
  if (!selectedModel) {
    openSettings();
    ui.settingsError.textContent = models.length
      ? 'OmniRoute belum mengembalikan model aktif. Aktifkan provider/model di dashboard OmniRoute; aplikasi akan memilihnya otomatis.'
      : 'Koneksi otomatis belum tersedia. Pastikan Termux dan OmniRoute aktif, lalu periksa URL API, API key, atau pengaturan CORS.';
    ui.settingsError.hidden = false;
    return;
  }
  const chat = ensureChat();
  chat.messages.push({ role: 'user', content: text });
  const assistant = { role: 'assistant', content: '', streaming: true };
  chat.messages.push(assistant);
  chat.updatedAt = Date.now();
  ui.input.value = '';
  resizeInput();
  saveChats(); render();
  controller = new AbortController();
  setBusy(true);
  try {
    const response = await fetch(`${requireBase()}/chat/completions`, {
      method: 'POST',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ model: selectedModel, messages: chat.messages.filter((message) => !message.streaming).map(({ role, content }) => ({ role, content })), stream: true }),
    });
    if (!response.ok) {
      const body = (await response.text()).slice(0, 500);
      throw new Error(response.status === 401 ? 'API key ditolak. Periksa API key pada Endpoint OmniRoute.' : `OmniRoute merespons ${response.status}${body ? `: ${body}` : ''}`);
    }
    await consumeStream(response, (chunk) => {
      assistant.content += chunk;
      assistant.streaming = false;
      chat.updatedAt = Date.now();
      saveChats();
      renderConversation();
    });
    assistant.streaming = false;
    if (!assistant.content) assistant.content = 'Model tidak mengembalikan teks. Coba model lain atau periksa log OmniRoute.';
  } catch (error) {
    assistant.streaming = false;
    if (error.name === 'AbortError') {
      if (!assistant.content) chat.messages.pop();
    } else {
      assistant.content = assistant.content ? `${assistant.content}\n\n[Koneksi terputus: ${explainNetworkError(error)}]` : explainNetworkError(error);
      setConnection('error', 'Koneksi terputus');
    }
  } finally {
    controller = null;
    chat.updatedAt = Date.now();
    saveChats();
    setBusy(false);
    render();
    ui.input.focus();
    if (appReloadPending) {
      appReloadPending = false;
      requestAppReload();
    }
  }
}
function resizeInput() {
  ui.input.style.height = 'auto';
  ui.input.style.height = `${Math.min(ui.input.scrollHeight, 180)}px`;
}

ui.form.addEventListener('submit', submitMessage);
ui.input.addEventListener('input', resizeInput);
ui.input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); submitMessage(); }
});
$('#newChatButton').addEventListener('click', startNewChat);
$('#openSidebar').addEventListener('click', openDrawer);
$('#closeSidebar').addEventListener('click', closeDrawer);
ui.scrim.addEventListener('click', closeDrawer);
$('#topSettings').addEventListener('click', openSettings);
$('#sidebarSettings').addEventListener('click', openSettings);
ui.settingsForm.addEventListener('submit', saveAndConnect);
ui.test.addEventListener('click', testConnection);
ui.copyStartCommand.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(START_COMMAND);
    showToast('Perintah aman disalin. Tempelkan di Termux lalu tekan Enter.');
  } catch {
    showToast('Clipboard tidak tersedia. Salin perintah yang ditampilkan secara manual.');
  }
});
ui.copySetupCommands.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(SETUP_COMMAND);
    showToast('Urutan setup disalin. Tempel di Termux dan jawab prompt paket jika muncul.');
  } catch {
    showToast('Clipboard tidak tersedia. Salin urutan perintah yang ditampilkan secara manual.');
  }
});
ui.refreshApp.addEventListener('click', async () => {
  ui.refreshApp.disabled = true;
  showToast('Memeriksa pembaruan…');
  try {
    const registration = serviceWorkerRegistration || await navigator.serviceWorker?.getRegistration();
    await registration?.update();
  } catch {}
  requestAppReload();
});
$('#suggestions').addEventListener('click', (event) => {
  const button = event.target.closest('[data-prompt]');
  if (!button) return;
  ui.input.value = button.dataset.prompt;
  resizeInput();
  ui.input.focus();
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !selectedModel && !controller) fetchModels({ showError: false });
});
document.addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); startNewChat(); }
  if (event.key === 'Escape' && ui.sidebar.classList.contains('open')) closeDrawer();
});

ui.baseUrl.value = settings.baseUrl || DEFAULT_URL;
try {
  const pendingDraft = sessionStorage.getItem(APP_DRAFT_KEY);
  if (pendingDraft) {
    ui.input.value = pendingDraft;
    sessionStorage.removeItem(APP_DRAFT_KEY);
    resizeInput();
  }
} catch {}
render();
setConnection('connecting', 'Menyambungkan…');
fetchModels({ showError: false });
setupAppUpdates();
