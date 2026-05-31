/**
 * app.js – My AI Assistant Frontend Logic
 * =========================================
 * Handles:
 *  • Theme switching (dark / light)
 *  • Sidebar & chat history management
 *  • Model selector UI
 *  • Sending messages and rendering responses
 *  • Markdown rendering (no external library – built-in)
 *  • Typing indicator
 *  • Toast notifications
 *  • Export / copy features
 *  • Settings modal
 *  • Keyboard shortcuts
 */

/* ============================================================
   STATE
   ============================================================ */
const state = {
  currentSessionId : null,
  currentProvider  : 'gemini',
  sessions         : [],
  isLoading        : false,
  theme            : localStorage.getItem('theme') || 'dark',
};

/* ============================================================
   CONSTANTS – provider metadata for the UI
   ============================================================ */
const PROVIDERS = [
  { key:'gemini',   name:'Gemini',   icon:'✨', desc:'Google Gemini AI'        },
  { key:'chatgpt',  name:'ChatGPT',  icon:'🤖', desc:'OpenAI GPT-4o'           },
  { key:'claude',   name:'Claude',   icon:'🧠', desc:'Anthropic Claude'         },
  { key:'deepseek', name:'DeepSeek', icon:'🌊', desc:'DeepSeek Chat'            },
  { key:'ollama',   name:'Ollama',   icon:'🦙', desc:'Local models via Ollama'  },
];

/* ============================================================
   DOM REFERENCES
   ============================================================ */
const $ = id => document.getElementById(id);
const dom = {
  app            : $('app'),
  sidebar        : $('sidebar'),
  chatList       : $('chat-list'),
  searchInput    : $('search-input'),
  btnNewChat     : $('btn-new-chat'),
  btnSidebarToggle: $('btn-sidebar-toggle'),
  mobileOverlay  : $('mobile-overlay'),
  modelSelector  : $('model-selector'),
  modelDropdown  : $('model-dropdown'),
  modelName      : $('model-name'),
  modelDot       : $('model-dot'),
  chatArea       : $('chat-area'),
  welcomeScreen  : $('welcome-screen'),
  messagesContainer: $('messages-container'),
  typingIndicator: $('typing-indicator'),
  userInput      : $('user-input'),
  sendBtn        : $('send-btn'),
  charCount      : $('char-count'),
  toastContainer : $('toast-container'),
  themeToggleBtn : $('btn-theme-toggle'),
  exportBtn      : $('btn-export'),
  clearBtn       : $('btn-clear'),
  settingsBtn    : $('btn-settings'),
  settingsModal  : $('settings-modal'),
  renameModal    : $('rename-modal'),
  deleteModal    : $('delete-modal'),
};

/* ============================================================
   INIT
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  applyTheme(state.theme);
  buildModelDropdown();
  loadSessions();
  setupEventListeners();
  updateModelUI(state.currentProvider);
});

/* ============================================================
   THEME
   ============================================================ */
function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('theme', theme);
  const icon = dom.themeToggleBtn.querySelector('svg use, svg');
  // swap icon label
  dom.themeToggleBtn.title = theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode';
}

function toggleTheme() {
  applyTheme(state.theme === 'dark' ? 'light' : 'dark');
}

/* ============================================================
   MODEL SELECTOR
   ============================================================ */
function buildModelDropdown() {
  const container = dom.modelDropdown;
  container.innerHTML = `<div class="dropdown-header">Select AI Model</div>`;
  PROVIDERS.forEach(p => {
    const div = document.createElement('div');
    div.className = 'model-option';
    div.dataset.key = p.key;
    div.innerHTML = `
      <div class="model-option-icon">${p.icon}</div>
      <div class="model-option-info">
        <div class="model-option-name">${p.name}</div>
        <div class="model-option-desc">${p.desc}</div>
      </div>
      <span class="model-option-status status-config" id="status-${p.key}">Setup</span>
    `;
    div.addEventListener('click', () => selectProvider(p.key));
    container.appendChild(div);
  });
  // Fetch live statuses
  fetchProviderStatuses();
}

async function fetchProviderStatuses() {
  try {
    const res = await fetch('/api/providers');
    if (!res.ok) return;
    const list = await res.json();
    list.forEach(p => {
      const badge = document.getElementById(`status-${p.key}`);
      if (!badge) return;
      if (p.available) {
        badge.textContent = 'Live';
        badge.className = 'model-option-status status-live';
      } else {
        badge.textContent = 'Setup';
        badge.className = 'model-option-status status-config';
      }
    });
  } catch (_) {}
}

function selectProvider(key) {
  state.currentProvider = key;
  updateModelUI(key);
  closeModelDropdown();
  // Update current session's provider if one is active
  if (state.currentSessionId) {
    fetch(`/api/chats/${state.currentSessionId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider: key }),
    });
  }
}

function updateModelUI(key) {
  const p = PROVIDERS.find(x => x.key === key);
  if (!p) return;
  dom.modelName.textContent = p.name;
  // Mark active in dropdown
  document.querySelectorAll('.model-option').forEach(el => {
    el.classList.toggle('selected', el.dataset.key === key);
  });
}

function toggleModelDropdown(e) {
  e.stopPropagation();
  dom.modelDropdown.classList.toggle('open');
}
function closeModelDropdown() {
  dom.modelDropdown.classList.remove('open');
}

/* ============================================================
   SESSION / CHAT HISTORY
   ============================================================ */
async function loadSessions(query = '') {
  try {
    const url = query ? `/api/chats?q=${encodeURIComponent(query)}` : '/api/chats';
    const res = await fetch(url);
    const sessions = await res.json();
    state.sessions = sessions;
    renderChatList(sessions);
  } catch (err) {
    console.error('Failed to load sessions', err);
  }
}

function renderChatList(sessions) {
  const list = dom.chatList;
  list.innerHTML = '';
  if (sessions.length === 0) {
    list.innerHTML = `<div style="padding:16px;text-align:center;color:var(--text-muted);font-size:13px;">No conversations yet</div>`;
    return;
  }
  sessions.forEach(s => {
    const item = document.createElement('div');
    item.className = 'chat-item' + (s.id === state.currentSessionId ? ' active' : '');
    item.dataset.id = s.id;
    item.innerHTML = `
      <svg class="chat-item-icon" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
      </svg>
      <span class="chat-item-title" title="${escapeHtml(s.title)}">${escapeHtml(s.title)}</span>
      <div class="chat-item-actions">
        <button class="rename-btn" title="Rename" onclick="openRenameModal(event, ${s.id}, '${escapeHtml(s.title).replace(/'/g,"\\'")}')">
          <svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button class="delete-btn" title="Delete" onclick="openDeleteModal(event, ${s.id})">
          <svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>
        </button>
      </div>
    `;
    item.addEventListener('click', e => {
      if (e.target.closest('.chat-item-actions')) return;
      loadSession(s.id);
    });
    list.appendChild(item);
  });
}

async function loadSession(sessionId) {
  try {
    const res = await fetch(`/api/chats/${sessionId}`);
    if (!res.ok) throw new Error('Session not found');
    const session = await res.json();
    state.currentSessionId = sessionId;
    state.currentProvider  = session.provider || 'gemini';
    updateModelUI(state.currentProvider);
    renderMessages(session.messages);
    setActiveChat(sessionId);
    closeMobileSidebar();
  } catch (err) {
    showToast('Failed to load conversation', 'error');
  }
}

function setActiveChat(sessionId) {
  document.querySelectorAll('.chat-item').forEach(el => {
    el.classList.toggle('active', parseInt(el.dataset.id) === sessionId);
  });
}

async function startNewChat() {
  state.currentSessionId = null;
  state.currentProvider  = 'gemini';
  updateModelUI('gemini');
  showWelcomeScreen();
  document.querySelectorAll('.chat-item').forEach(el => el.classList.remove('active'));
  dom.userInput.focus();
  closeMobileSidebar();
}

/* ============================================================
   MESSAGE RENDERING
   ============================================================ */
function showWelcomeScreen() {
  dom.welcomeScreen.style.display = 'flex';
  dom.messagesContainer.innerHTML = '';
}

function hideWelcomeScreen() {
  dom.welcomeScreen.style.display = 'none';
}

function renderMessages(messages) {
  hideWelcomeScreen();
  dom.messagesContainer.innerHTML = '';
  messages.forEach(m => appendMessage(m.role, m.content, m.provider, m.created_at, false));
  scrollToBottom();
}

function appendMessage(role, content, provider, timestamp, animate = true) {
  hideWelcomeScreen();

  const p = PROVIDERS.find(x => x.key === provider) || { icon: '🤖', name: provider };
  const isUser = role === 'user';
  const timeStr = timestamp ? formatTime(timestamp) : formatTime(new Date().toISOString());

  const row = document.createElement('div');
  row.className = `message-row ${isUser ? 'user-row' : 'ai-row'}`;
  if (!animate) row.style.animation = 'none';

  const avatarHtml = isUser
    ? `<div class="msg-avatar user-av">U</div>`
    : `<div class="msg-avatar ai-av">${p.icon}</div>`;

  const senderName = isUser ? 'You' : p.name;
  const providerBadge = !isUser ? `<span class="msg-provider-badge">${p.name}</span>` : '';

  const renderedContent = isUser ? escapeHtml(content).replace(/\n/g, '<br>') : renderMarkdown(content);

  row.innerHTML = `
    ${avatarHtml}
    <div class="msg-content-wrap">
      <div class="msg-meta">
        <span class="msg-sender">${senderName}</span>
        ${providerBadge}
        <span class="msg-time">${timeStr}</span>
      </div>
      <div class="msg-bubble">${renderedContent}</div>
      <div class="msg-actions">
        <button class="msg-action-btn" onclick="copyMessage(this, ${JSON.stringify(content)})">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          Copy
        </button>
      </div>
    </div>
  `;

  // Add copy buttons to code blocks
  row.querySelectorAll('pre').forEach(pre => {
    const btn = document.createElement('button');
    btn.className = 'code-copy-btn';
    btn.textContent = 'Copy';
    btn.addEventListener('click', () => {
      navigator.clipboard.writeText(pre.querySelector('code')?.textContent || pre.textContent);
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.textContent = 'Copy'; }, 2000);
    });
    pre.style.position = 'relative';
    pre.appendChild(btn);
  });

  dom.messagesContainer.appendChild(row);
  if (animate) scrollToBottom();
}

/* ============================================================
   SIMPLE MARKDOWN RENDERER
   ============================================================ */
function renderMarkdown(text) {
  if (!text) return '';
  let html = escapeHtml(text);

  // Code blocks (``` ... ```)
  html = html.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) => {
    return `<pre><code class="language-${lang || 'text'}">${code.trim()}</code></pre>`;
  });

  // Inline code
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

  // Bold
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/__([^_]+)__/g, '<strong>$1</strong>');

  // Italic
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  html = html.replace(/_([^_]+)_/g, '<em>$1</em>');

  // Headings
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^## (.+)$/gm,  '<h2>$1</h2>');
  html = html.replace(/^# (.+)$/gm,   '<h1>$1</h1>');

  // Blockquote
  html = html.replace(/^&gt; (.+)$/gm, '<blockquote>$1</blockquote>');

  // Unordered lists
  html = html.replace(/^[\*\-] (.+)$/gm, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>');

  // Ordered lists
  html = html.replace(/^\d+\. (.+)$/gm, '<li>$1</li>');

  // Links
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

  // Line breaks / paragraphs
  html = html.split(/\n\n+/).map(para => {
    if (para.startsWith('<h') || para.startsWith('<ul') || para.startsWith('<ol') || para.startsWith('<pre') || para.startsWith('<blockquote')) {
      return para;
    }
    return `<p>${para.replace(/\n/g, '<br>')}</p>`;
  }).join('\n');

  return html;
}

/* ============================================================
   SEND MESSAGE
   ============================================================ */
async function sendMessage() {
  const text = dom.userInput.value.trim();
  if (!text || state.isLoading) return;

  state.isLoading = true;
  dom.sendBtn.disabled = true;
  dom.userInput.value = '';
  updateCharCount();
  autoResizeTextarea();

  // Optimistic UI: show user message immediately
  appendMessage('user', text, state.currentProvider, new Date().toISOString());
  showTypingIndicator();

  try {
    const body = {
      message  : text,
      provider : state.currentProvider,
    };
    if (state.currentSessionId) body.session_id = state.currentSessionId;

    const res  = await fetch('/api/chat', {
      method : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body   : JSON.stringify(body),
    });

    if (!res.ok) {
      const errData = await res.json();
      throw new Error(errData.error || 'Server error');
    }

    const data = await res.json();

    // If this was a new session, register it
    if (!state.currentSessionId) {
      state.currentSessionId = data.session_id;
      await loadSessions();
      setActiveChat(data.session_id);
    } else {
      // Refresh sidebar (title might have changed)
      loadSessions();
    }

    hideTypingIndicator();
    appendMessage('assistant', data.response, state.currentProvider, new Date().toISOString());

  } catch (err) {
    hideTypingIndicator();
    appendMessage('assistant', `❌ Error: ${err.message}`, state.currentProvider, new Date().toISOString());
    showToast('Failed to send message', 'error');
  } finally {
    state.isLoading = false;
    dom.sendBtn.disabled = false;
    dom.userInput.focus();
  }
}

/* ============================================================
   TYPING INDICATOR
   ============================================================ */
function showTypingIndicator() {
  const p = PROVIDERS.find(x => x.key === state.currentProvider) || { icon: '🤖' };
  dom.typingIndicator.querySelector('.typing-avatar').textContent = p.icon;
  dom.typingIndicator.classList.add('visible');
  scrollToBottom();
}
function hideTypingIndicator() {
  dom.typingIndicator.classList.remove('visible');
}

/* ============================================================
   AUTO-SCROLL
   ============================================================ */
function scrollToBottom() {
  requestAnimationFrame(() => {
    dom.chatArea.scrollTop = dom.chatArea.scrollHeight;
  });
}

/* ============================================================
   CHAR COUNT & TEXTAREA RESIZE
   ============================================================ */
function updateCharCount() {
  const len = dom.userInput.value.length;
  const max = 4000;
  dom.charCount.textContent = `${len}/${max}`;
  dom.charCount.className = '';
  if (len > max * 0.9) dom.charCount.classList.add('warn');
  if (len >= max)       dom.charCount.classList.add('error');
}

function autoResizeTextarea() {
  const ta = dom.userInput;
  ta.style.height = 'auto';
  ta.style.height = Math.min(ta.scrollHeight, 200) + 'px';
}

/* ============================================================
   MODALS
   ============================================================ */
let _renameTarget = null;
let _deleteTarget = null;

function openRenameModal(e, sessionId, currentTitle) {
  e.stopPropagation();
  _renameTarget = sessionId;
  dom.renameModal.querySelector('#rename-input').value = currentTitle;
  dom.renameModal.classList.add('open');
  dom.renameModal.querySelector('#rename-input').focus();
}

function closeRenameModal() { dom.renameModal.classList.remove('open'); }

async function confirmRename() {
  const newTitle = dom.renameModal.querySelector('#rename-input').value.trim();
  if (!newTitle || !_renameTarget) return;
  try {
    await fetch(`/api/chats/${_renameTarget}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: newTitle }),
    });
    closeRenameModal();
    loadSessions();
    showToast('Chat renamed', 'success');
  } catch (_) { showToast('Rename failed', 'error'); }
}

function openDeleteModal(e, sessionId) {
  e.stopPropagation();
  _deleteTarget = sessionId;
  dom.deleteModal.classList.add('open');
}
function closeDeleteModal() { dom.deleteModal.classList.remove('open'); }

async function confirmDelete() {
  if (!_deleteTarget) return;
  try {
    await fetch(`/api/chats/${_deleteTarget}`, { method: 'DELETE' });
    if (state.currentSessionId === _deleteTarget) {
      state.currentSessionId = null;
      showWelcomeScreen();
    }
    closeDeleteModal();
    loadSessions();
    showToast('Chat deleted', 'success');
  } catch (_) { showToast('Delete failed', 'error'); }
}

/* Clear chat messages */
async function clearChat() {
  if (!state.currentSessionId) return;
  if (!confirm('Clear all messages in this chat?')) return;
  try {
    await fetch(`/api/chats/${state.currentSessionId}/messages`, { method: 'DELETE' });
    dom.messagesContainer.innerHTML = '';
    showWelcomeScreen();
    showToast('Chat cleared', 'info');
  } catch (_) { showToast('Clear failed', 'error'); }
}

/* ============================================================
   EXPORT
   ============================================================ */
async function exportChat() {
  if (!state.currentSessionId) {
    showToast('No active chat to export', 'warning');
    return;
  }
  try {
    const res  = await fetch(`/api/chats/${state.currentSessionId}/export`);
    const data = await res.json();
    const blob = new Blob([data.text], { type: 'text/plain' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `${data.title || 'chat'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Chat exported as TXT', 'success');
  } catch (_) { showToast('Export failed', 'error'); }
}

/* ============================================================
   COPY MESSAGE
   ============================================================ */
function copyMessage(btn, text) {
  navigator.clipboard.writeText(text).then(() => {
    btn.innerHTML = `<svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><polyline points="20 6 9 11 4 16"/></svg> Copied!`;
    setTimeout(() => {
      btn.innerHTML = `<svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copy`;
    }, 2000);
    showToast('Copied to clipboard', 'success');
  });
}

/* ============================================================
   TOAST NOTIFICATIONS
   ============================================================ */
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-icon"></span><span class="toast-msg">${escapeHtml(message)}</span>`;
  dom.toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

/* ============================================================
   SETTINGS MODAL
   ============================================================ */
function openSettings() { dom.settingsModal.classList.add('open'); }
function closeSettings() { dom.settingsModal.classList.remove('open'); }

/* ============================================================
   MOBILE SIDEBAR
   ============================================================ */
function toggleMobileSidebar() {
  dom.sidebar.classList.toggle('mobile-open');
  dom.mobileOverlay.classList.toggle('visible');
}
function closeMobileSidebar() {
  dom.sidebar.classList.remove('mobile-open');
  dom.mobileOverlay.classList.remove('visible');
}

/* ============================================================
   SUGGESTION CARDS (welcome screen)
   ============================================================ */
function useSuggestion(text) {
  dom.userInput.value = text;
  updateCharCount();
  autoResizeTextarea();
  dom.userInput.focus();
}

/* ============================================================
   UTILS
   ============================================================ */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;')
    .replace(/'/g,'&#39;');
}

function formatTime(isoString) {
  try {
    const d = new Date(isoString + (isoString.endsWith('Z') ? '' : 'Z'));
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch (_) { return ''; }
}

/* ============================================================
   EVENT LISTENERS
   ============================================================ */
function setupEventListeners() {
  // Theme
  dom.themeToggleBtn.addEventListener('click', toggleTheme);

  // New chat
  dom.btnNewChat.addEventListener('click', startNewChat);

  // Sidebar toggle (mobile)
  dom.btnSidebarToggle?.addEventListener('click', toggleMobileSidebar);
  dom.mobileOverlay?.addEventListener('click', closeMobileSidebar);

  // Model selector
  dom.modelSelector.addEventListener('click', toggleModelDropdown);
  document.addEventListener('click', e => {
    if (!dom.modelSelector.contains(e.target)) closeModelDropdown();
  });

  // Search
  let searchTimeout;
  dom.searchInput.addEventListener('input', e => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => loadSessions(e.target.value.trim()), 300);
  });

  // Send button
  dom.sendBtn.addEventListener('click', sendMessage);

  // Enter key (Shift+Enter = new line)
  dom.userInput.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  // Char count & auto-resize
  dom.userInput.addEventListener('input', () => {
    updateCharCount();
    autoResizeTextarea();
  });

  // Export
  dom.exportBtn.addEventListener('click', exportChat);

  // Clear
  dom.clearBtn.addEventListener('click', clearChat);

  // Settings
  dom.settingsBtn.addEventListener('click', openSettings);
  document.getElementById('close-settings').addEventListener('click', closeSettings);
  dom.settingsModal.addEventListener('click', e => {
    if (e.target === dom.settingsModal) closeSettings();
  });

  // Rename modal
  document.getElementById('btn-cancel-rename').addEventListener('click', closeRenameModal);
  document.getElementById('btn-confirm-rename').addEventListener('click', confirmRename);
  dom.renameModal.addEventListener('click', e => { if (e.target === dom.renameModal) closeRenameModal(); });
  document.getElementById('rename-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') confirmRename();
  });

  // Delete modal
  document.getElementById('btn-cancel-delete').addEventListener('click', closeDeleteModal);
  document.getElementById('btn-confirm-delete').addEventListener('click', confirmDelete);
  dom.deleteModal.addEventListener('click', e => { if (e.target === dom.deleteModal) closeDeleteModal(); });

  // Global keyboard shortcuts
  document.addEventListener('keydown', e => {
    // Ctrl/Cmd + K → focus search
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      dom.searchInput.focus();
    }
    // Ctrl/Cmd + N → new chat
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
      e.preventDefault();
      startNewChat();
    }
    // Escape → close modals / dropdown
    if (e.key === 'Escape') {
      closeModelDropdown();
      closeSettings();
      closeRenameModal();
      closeDeleteModal();
    }
  });
}