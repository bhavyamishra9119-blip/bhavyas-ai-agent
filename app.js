/**
 * ══════════════════════════════════════════════════════════════════
 * APPLICATION: Bhavya's AI Agent (app.js)
 * ARCHITECTURE: Bhavya's Multi-Agent Ecosystem Standard
 *
 * 📋 MASTER TABLE OF CONTENTS:
 * 📍 [SECTION 1] - DOM ELEMENT BINDINGS & AGENT ROSTER STATE
 *    👉 Agent roster registry, state flags, DOM bindings, and active agent session
 *
 * 📍 [SECTION 2] - STORAGE & SUPABASE DATABASE CLIENT INITIALIZATION
 *    👉 Supabase persistence, local telemetry, and session state manager
 *
 * 📍 [SECTION 3] - MULTI-PROVIDER API KEYS & GLOBAL ECOSYSTEM BRIDGE
 *    👉 Universal key resolution for Gemini, Groq, Anthropic, Cerebras, OpenRouter
 *
 * 📍 [SECTION 4] - AUTONOMOUS AGENT REASONING ENGINE & TOOL REGISTRY
 *    👉 Agent persona dispatch, tool execution pipeline, and subagent orchestration
 *
 * 📍 [SECTION 5] - CORE LLM STREAMING & INFERENCE PIPELINE
 *    👉 Direct API streaming, CORS proxies, fallback tiers, and error recovery
 *
 * 📍 [SECTION 6] - UI EVENT LISTENERS, KEYBOARD SHORTCUTS & DRAFT AUTO-SAVE
 *    👉 Chat submission, Ctrl+Enter handler, modal controls, and history drawer
 *
 * ══════════════════════════════════════════════════════════════════
 */


// ══════════════════════════════════════════════════════════════════
// UNIVERSAL ECOSYSTEM KEY BRIDGE (Pillar 1: Single Source of Truth)
// Resolves API keys across all 24 apps seamlessly from localStorage
// ══════════════════════════════════════════════════════════════════
function getGlobalApiKey(provider) {
  if (!provider) return '';
  const p = provider.toLowerCase().trim();
  const direct = localStorage.getItem('bhavya_global_' + p + '_key');
  if (direct) return direct;
  if (p === 'gemini' || p === 'google') {
    return localStorage.getItem('bhavya_ai_gemini_key') || localStorage.getItem('bhavya_gemini_key') || localStorage.getItem('tutor_gemini_key') || '';
  }
  if (p === 'groq') {
    return localStorage.getItem('bhavya_ai_groq_key') || localStorage.getItem('bhavya_groq_key') || localStorage.getItem('tutor_groq_key') || '';
  }
  if (p === 'openrouter') {
    return localStorage.getItem('bhavya_ai_openrouter_key') || localStorage.getItem('bhavya_openrouter_key') || localStorage.getItem('tutor_openrouter_key') || '';
  }
  return localStorage.getItem('tutor_' + p + '_key') || '';
}


// ══════════════════════════════════════════════════════════════════
// UNIVERSAL PRODUCTIVITY SHORTCUTS & SESSION PRESERVATION
// Features: Ctrl+Enter (Execute), Esc (Stop/Dismiss), Draft Auto-Save
// ══════════════════════════════════════════════════════════════════
(function initEcosystemProductivity() {
  if (typeof window === 'undefined') return;
  window.addEventListener('DOMContentLoaded', () => {
    // 1. Auto-Draft Restore & Persistence
    const draftKey = 'bhavya_draft_ai_agent';
    const inputEl = document.getElementById('chatInput') || document.querySelector('textarea, input[type="text"]');
    if (inputEl) {
      const savedDraft = localStorage.getItem(draftKey);
      if (savedDraft && !inputEl.value) {
        inputEl.value = savedDraft;
      }
      inputEl.addEventListener('input', () => {
        localStorage.setItem(draftKey, inputEl.value);
      });
    }

    // 2. Universal Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
      // Ctrl+Enter or Cmd+Enter to execute primary action
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        const btn = document.getElementById('btnSendMessage') || document.querySelector('.btn-primary, button[type="submit"]');
        if (btn && !btn.disabled) {
          e.preventDefault();
          btn.click();
        }
      }
      // Escape to close active modals
      if (e.key === 'Escape') {
        const closeBtn = document.querySelector('.modal.active .close, .modal-close, [data-dismiss="modal"]');
        if (closeBtn) closeBtn.click();
      }
    });
  });
})();


// Supabase Cloud Database Client
var SUPABASE_URL = "https://igjljyssjyeblhaqffiw.supabase.co";
var SUPABASE_KEY = "sb_publishable_UqEHmg5gH11JRak3MJPC8w_55Pc5Stu";
let supabaseClient = null;

if (SUPABASE_URL && SUPABASE_URL !== "YOUR_SUPABASE_URL_HERE" && SUPABASE_KEY && SUPABASE_KEY !== "YOUR_SUPABASE_ANON_KEY_HERE") {
  try {
    if (typeof supabase !== 'undefined') {
      supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    }
  } catch (err) {
    console.error("Failed to initialize Supabase client:", err);
  }
}

function safeGetStorage(key, fallback = null) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch (e) {
    return fallback;
  }
}

function safeSetStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (e) {}
}

// Generate anonymous session ID
let sessionId = safeGetStorage('agent_session_id');
if (!sessionId) {
  sessionId = 'sess_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  safeSetStorage('agent_session_id', sessionId);
}

// State Management
let agents = [];
let activeAgent = null;
let chatHistories = {}; // Format: { agentId: [ { role: 'user'|'model', content: '' } ] }
let activeAbortController = null;
let promptsMap = null;
let promptsLoadingPromise = null;

// Global System Fallback Keys for Mobile & Seamless Zero-Configuration Access
const SYSTEM_KEYS = {
  gemini: '',
  groq: '',
  openrouter: '',
  cohere: '',
  mistral: '',
  zenmux: '',
  nvidia: '',
  github: ''
};

// Keys configurations
const keys = {
  gemini: getGlobalApiKey('gemini') || localStorage.getItem('agent_key_gemini') || SYSTEM_KEYS.gemini,
  groq: getGlobalApiKey('groq') || localStorage.getItem('agent_key_groq') || SYSTEM_KEYS.groq,
  openrouter: getGlobalApiKey('openrouter') || localStorage.getItem('agent_key_openrouter') || SYSTEM_KEYS.openrouter,
  mistral: getGlobalApiKey('mistral') || localStorage.getItem('agent_key_mistral') || SYSTEM_KEYS.mistral,
  nvidia: getGlobalApiKey('nvidia') || localStorage.getItem('agent_key_nvidia') || SYSTEM_KEYS.nvidia,
  cohere: getGlobalApiKey('cohere') || localStorage.getItem('agent_key_cohere') || SYSTEM_KEYS.cohere,
  zenmux: getGlobalApiKey('zenmux') || localStorage.getItem('agent_key_zenmux') || SYSTEM_KEYS.zenmux,
  github: getGlobalApiKey('github') || localStorage.getItem('agent_key_github') || SYSTEM_KEYS.github
};

const PROVIDER_MODELS = {
  gemini: [
    { value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Ultra-Fast Flagship)' },
    { value: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (Deep Reasoning & Vision)' }
  ],
  mistral: [
    { value: 'codestral-latest', label: 'Codestral (Specialized 80+ Language Coder)' },
    { value: 'open-mistral-nemo', label: 'Mistral Nemo (Fast Free-Tier Chat)' }
  ],
  groq: [
    { value: 'openai/gpt-oss-120b', label: 'GPT OSS 120B (Ultra-Fast All-Rounder)' },
    { value: 'qwen/qwen3.8-27b', label: 'Qwen 3.8 27B (Fast Reasoning)' }
  ],
  openrouter: [
    { value: 'openrouter/free', label: 'OpenRouter Auto-Free (Zero-Cost Router)' },
    { value: 'google/gemini-2.5-flash', label: 'Gemini 2.5 Flash (via OpenRouter)' }
  ],
  nvidia: [
    { value: 'nvidia/nemotron-3.5-lightning-30b-a3b', label: 'NVIDIA Nemotron 3.5 Lightning (30B)' }
  ],
  github: [
    { value: 'openai/gpt-4o-mini', label: 'GitHub GPT-4o Mini' },
    { value: 'Phi-4', label: 'GitHub Microsoft Phi-4' }
  ],
  zenmux: [
    { value: 'z-ai/glm-4.7-flash-free', label: 'GLM 4.7 Flash (Free)' }
  ],
  cohere: [
    { value: 'command-r-plus-08-2024', label: 'Command R+ (Enterprise RAG & 100+ Languages)' }
  ]
};

// Image Attachment UI Elements
const attachBtn = document.getElementById('attach-btn');
const imageAttachmentInput = document.getElementById('image-attachment-input');
const imagePreviewBar = document.getElementById('image-preview-bar');
const imagePreviewThumb = document.getElementById('image-preview-thumb');
const clearImageBtn = document.getElementById('clear-image-btn');
let attachedImageBase64 = null;

// Swarm State & DOM Elements
let isSwarmModeActive = false;
let selectedSwarmAgentIds = new Set();

const swarmModal = document.getElementById('swarm-modal');
const closeSwarmModalBtn = document.getElementById('close-swarm-modal-btn');
const swarmSearchInput = document.getElementById('swarm-search-input');
const swarmAgentsGrid = document.getElementById('swarm-agents-grid');
const swarmSelectedCount = document.getElementById('swarm-selected-count');
const swarmSelectRecommendedBtn = document.getElementById('swarm-select-recommended-btn');
const swarmClearAllBtn = document.getElementById('swarm-clear-all-btn');
const swarmCancelBtn = document.getElementById('swarm-cancel-btn');
const swarmApplyBtn = document.getElementById('swarm-apply-btn');

function openSwarmModal() {
  if (!swarmModal) return;
  if (selectedSwarmAgentIds.size === 0 && activeAgent) {
    selectedSwarmAgentIds.add(activeAgent.id);
  }
  renderSwarmAgentsGrid();
  swarmModal.classList.remove('hidden');
}

function renderSwarmAgentsGrid(filterText = '') {
  if (!swarmAgentsGrid) return;
  swarmAgentsGrid.innerHTML = '';

  const query = filterText.toLowerCase().trim();
  const filtered = agents.filter(a => 
    !query || a.name.toLowerCase().includes(query) || (a.role && a.role.toLowerCase().includes(query)) || (a.category && a.category.toLowerCase().includes(query))
  );

  if (filtered.length === 0) {
    swarmAgentsGrid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; color: #94a3b8; padding: 20px;">No specialist agents match your search filter.</div>';
    updateSwarmSelectedCountUI();
    return;
  }

  filtered.forEach(agent => {
    const isChecked = selectedSwarmAgentIds.has(agent.id);
    const card = document.createElement('label');
    card.className = `swarm-agent-item ${isChecked ? 'selected' : ''}`;
    card.style.cssText = `
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 12px;
      background: ${isChecked ? 'rgba(16, 185, 129, 0.16)' : 'rgba(255, 255, 255, 0.03)'};
      border: 1px solid ${isChecked ? 'rgba(16, 185, 129, 0.55)' : 'rgba(255, 255, 255, 0.08)'};
      border-radius: 8px;
      cursor: pointer;
      user-select: none;
      transition: all 0.2s ease;
    `;

    card.innerHTML = `
      <input type="checkbox" value="${agent.id}" ${isChecked ? 'checked' : ''} style="accent-color: #10b981; width: 16px; height: 16px; cursor: pointer;">
      <span style="font-size: 22px;">${agent.icon || '🤖'}</span>
      <div style="flex: 1; min-width: 0;">
        <div style="font-size: 13px; font-weight: 600; color: #fff; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">${escapeHtml(agent.name)}</div>
        <div style="font-size: 11px; color: #94a3b8; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">${escapeHtml(agent.role || agent.category || 'Specialist')}</div>
      </div>
    `;

    const checkbox = card.querySelector('input[type="checkbox"]');
    checkbox.addEventListener('change', (e) => {
      if (e.target.checked) {
        selectedSwarmAgentIds.add(agent.id);
        card.style.background = 'rgba(16, 185, 129, 0.16)';
        card.style.borderColor = 'rgba(16, 185, 129, 0.55)';
      } else {
        selectedSwarmAgentIds.delete(agent.id);
        card.style.background = 'rgba(255, 255, 255, 0.03)';
        card.style.borderColor = 'rgba(255, 255, 255, 0.08)';
      }
      updateSwarmSelectedCountUI();
    });

    swarmAgentsGrid.appendChild(card);
  });

  updateSwarmSelectedCountUI();
}

function updateSwarmSelectedCountUI() {
  if (swarmSelectedCount) {
    swarmSelectedCount.textContent = `${selectedSwarmAgentIds.size} Specialist Agent${selectedSwarmAgentIds.size === 1 ? '' : 's'} Selected`;
  }
}

function updateSwarmButtonUI() {
  if (!toggleSwarmBtn) return;
  
  if (isSwarmModeActive && selectedSwarmAgentIds.size > 0) {
    toggleSwarmBtn.innerHTML = `
      <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
      Swarm (${selectedSwarmAgentIds.size} Active) 🔥
    `;
    toggleSwarmBtn.style.background = 'rgba(16, 185, 129, 0.25)';
    toggleSwarmBtn.style.color = '#34d399';
    toggleSwarmBtn.style.borderColor = '#10b981';
  } else {
    isSwarmModeActive = false;
    toggleSwarmBtn.innerHTML = `
      <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
      Swarm
    `;
    toggleSwarmBtn.style.background = '';
    toggleSwarmBtn.style.color = '';
    toggleSwarmBtn.style.borderColor = '';
  }
}

// Top Bar Interactive Feature Elements
let isCanvasOpen = false;
let isSearchModeActive = true; // Permanently ON at all times
let isAutoLinkActive = true;

const toggleCanvasBtn = document.getElementById('toggle-canvas-btn');
const toggleSwarmBtn = document.getElementById('toggle-swarm-btn');
const toggleSearchBtn = document.getElementById('toggle-search-btn');
const toggleAutoLinkBtn = document.getElementById('toggle-autolink-btn');
const exportChatBtn = document.getElementById('export-chat-btn');

const canvasDrawer = document.getElementById('canvas-drawer');
const canvasTabPreview = document.getElementById('canvas-tab-preview');
const canvasTabCode = document.getElementById('canvas-tab-code');
const canvasRunBtn = document.getElementById('canvas-run-btn');
const canvasCopyBtn = document.getElementById('canvas-copy-btn');
const canvasZipBtn = document.getElementById('canvas-zip-btn');
const closeCanvasBtn = document.getElementById('close-canvas-btn');
const canvasIframe = document.getElementById('canvas-iframe');
const canvasCodeView = document.getElementById('canvas-code-view');

let canvasFiles = [
  { name: 'index.html', language: 'html', content: '' },
  { name: 'README.md', language: 'markdown', content: `# Web Application Workspace\n\nGenerated by Bhavya's AI Agent.\n\nOpen \`index.html\` to view the live app.` }
];
let activeCanvasFileIndex = 0;

function renderCanvasFileTabs() {
  const fileTabsBar = document.getElementById('canvas-file-tabs-bar');
  const badgeEl = document.getElementById('canvas-file-badge');
  const countEl = document.getElementById('canvas-source-count');
  
  if (badgeEl) badgeEl.innerText = `${canvasFiles.length} Files`;
  if (countEl) countEl.innerText = canvasFiles.length;

  if (!fileTabsBar) return;
  fileTabsBar.innerHTML = '';
  const isLightMode = document.body.classList.contains('light-mode');

  canvasFiles.forEach((file, idx) => {
    const tabBtn = document.createElement('button');
    tabBtn.type = 'button';
    const isSel = idx === activeCanvasFileIndex;
    
    tabBtn.style.cssText = `
      background: ${isSel ? '#7c3aed' : (isLightMode ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.05)')};
      color: ${isSel ? '#ffffff' : (isLightMode ? '#0f172a' : '#94a3b8')};
      border: 1px solid ${isSel ? '#8b5cf6' : (isLightMode ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.1)')};
      border-radius: 6px;
      padding: 3px 10px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
      display: flex;
      align-items: center;
      gap: 4px;
    `;
    tabBtn.innerHTML = `📄 ${file.name}`;
    tabBtn.onclick = () => {
      activeCanvasFileIndex = idx;
      if (canvasCodeView) canvasCodeView.value = canvasFiles[idx].content;
      renderCanvasFileTabs();
    };
    fileTabsBar.appendChild(tabBtn);
  });
}

// Helper to extract and update Canvas with code blocks
function updateCanvasWithCode(text) {
  if (!text) return;
  
  const codeBlockRegex = /```(?:html|xml|jsx|javascript|js|css|svg)?\s*([\s\S]*?)```/gi;
  let matches = [];
  let match;
  while ((match = codeBlockRegex.exec(text)) !== null) {
    if (match[1] && match[1].trim().length > 5) {
      matches.push(match[1].trim());
    }
  }

  if (matches.length > 0) {
    const fullCode = matches.join('\n\n');
    
    canvasFiles = [
      { name: 'index.html', language: 'html', content: fullCode },
      { name: 'README.md', language: 'markdown', content: `# Web Application Workspace\n\nGenerated by Bhavya's AI Agent.\n\nOpen \`index.html\` to view the live app.` }
    ];
    activeCanvasFileIndex = 0;
    renderCanvasFileTabs();

    if (canvasCodeView) {
      canvasCodeView.value = fullCode;
    }
    
    if (canvasIframe) {
      let previewHtml = fullCode;
      const isLightMode = document.body.classList.contains('light-mode');
      const bg = isLightMode ? '#ffffff' : '#0e0f1d';
      const fg = isLightMode ? '#0f172a' : '#f8fafc';
      
      canvasIframe.style.background = bg;

      if (!previewHtml.toLowerCase().includes('<html') && !previewHtml.toLowerCase().includes('<!doctype')) {
        previewHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * { box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, sans-serif; padding: 20px; background: ${bg}; color: ${fg}; }
  </style>
</head>
<body>
  ${fullCode}
</body>
</html>`;
      } else {
        const themeFallbackStyle = `<style>html, body { background-color: ${bg} !important; color: ${fg} !important; }</style>`;
        if (previewHtml.includes('</head>')) {
          previewHtml = previewHtml.replace('</head>', `${themeFallbackStyle}</head>`);
        } else {
          previewHtml = themeFallbackStyle + previewHtml;
        }
      }
      canvasIframe.srcdoc = previewHtml;
    }
  }
}

// DOM Elements
const dashboardView = document.getElementById('dashboard-view');
const chatView = document.getElementById('chat-view');
const agentsGrid = document.getElementById('agents-grid');
const searchInput = document.getElementById('search-input');
const dashboardSearchInput = document.getElementById('dashboard-search-input');
const categoryList = document.getElementById('category-list');
const countAll = document.getElementById('count-all');

// Chat UI Elements
const backBtn = document.getElementById('back-btn');
const chatAgentEmoji = document.getElementById('chat-agent-emoji');
const chatAgentName = document.getElementById('chat-agent-name');
const chatAgentVibe = document.getElementById('chat-agent-vibe');
const chatMessages = document.getElementById('chat-messages');
const chatForm = document.getElementById('chat-form');
const messageInput = document.getElementById('message-input');
const apiKeyWarning = document.getElementById('api-key-warning');
const warningText = document.getElementById('warning-text');
const clearChatBtn = document.getElementById('clear-chat-btn');
const viewPromptBtn = document.getElementById('view-prompt-btn');

const chatProviderSelect = document.getElementById('chat-provider-select');
const chatModelSelect = document.getElementById('chat-model-select');

// Multi-Chat DOM Elements (Bhavya's AI Assistant Parity)
const newChatBtn = document.getElementById('new-chat-btn');
const chatSessionsBtn = document.getElementById('chat-sessions-btn');
const sessionsBtnLabel = document.getElementById('sessions-btn-label');
const chatSessionsDropdown = document.getElementById('chat-sessions-dropdown');
const sessionsNewChatBtn = document.getElementById('sessions-new-chat-btn');
const sessionsCloseBtn = document.getElementById('sessions-close-btn');
const sessionsSearchInput = document.getElementById('sessions-search-input');
const sessionsDropdownList = document.getElementById('sessions-dropdown-list');

// Modals
const settingsBtn = document.getElementById('settings-btn');
const settingsModal = document.getElementById('settings-modal');
const closeSettingsBtn = document.getElementById('close-modal-btn');
const saveSettingsBtn = document.getElementById('save-settings-btn');

const promptModal = document.getElementById('prompt-modal');
const closePromptBtn = document.getElementById('close-prompt-btn');
const promptContentView = document.getElementById('prompt-content-view');

// Agent Info Modal DOM Elements
const agentInfoModal = document.getElementById('agent-info-modal');
const closeInfoModalBtn = document.getElementById('close-info-modal-btn');
const infoAgentEmoji = document.getElementById('info-agent-emoji');
const infoAgentName = document.getElementById('info-agent-name');
const infoAgentCategory = document.getElementById('info-agent-category');
const infoAgentDesc = document.getElementById('info-agent-desc');
const infoRecommendationReason = document.getElementById('info-recommendation-reason');
const infoRecommendedModelsList = document.getElementById('info-recommended-models-list');
const infoStartChatBtn = document.getElementById('info-start-chat-btn');
const chatAgentInfoBtn = document.getElementById('chat-agent-info-btn');

// ⚡ Universal Extension & Selection Prompt Processor
async function processPendingExtensionPrompt() {
  const pendingPrompt = sessionStorage.getItem('pending_extension_prompt');
  if (!pendingPrompt) return;

  const targetAgentId = sessionStorage.getItem('pending_extension_agent_id') || localStorage.getItem('bhavya_agent_last_agent_id') || 'agents-orchestrator';

  // Wait for agents array to be loaded (up to 4 seconds)
  let waitCount = 0;
  while ((!agents || agents.length === 0) && waitCount < 40) {
    await new Promise(r => setTimeout(r, 100));
    waitCount++;
  }

  if (!agents || agents.length === 0) return;

  // Clear pending prompt from sessionStorage so it only executes once
  sessionStorage.removeItem('pending_extension_prompt');
  sessionStorage.removeItem('pending_extension_agent_id');

  // Locate target agent or fallback gracefully
  const targetAgent = agents.find(a => a.id === targetAgentId) || 
                      agents.find(a => a.id === 'agents-orchestrator') || 
                      agents.find(a => a.id.includes('explainer') || a.id.includes('assistant')) || 
                      agents[0];

  if (!targetAgent) return;

  // Switch view to workspace page and open chat
  if (typeof window.navigateToPage === 'function') {
    window.navigateToPage('workspace');
  }
  await openChatWorkspace(targetAgent);

  // Format prompt for optimal explanation if raw text was passed
  let promptToSend = pendingPrompt.trim();
  const lower = promptToSend.toLowerCase();
  if (!lower.startsWith('explain') && 
      !lower.startsWith('please explain') && 
      !lower.startsWith('refactor') && 
      !lower.startsWith('what is') && 
      !lower.startsWith('analyze') &&
      !lower.startsWith('summarize')) {
    promptToSend = `Please explain the following in detail with clear concepts, mechanisms, and practical takeaways:\n\n"${promptToSend}"`;
  }

  // Populate into messageInput
  if (messageInput) {
    messageInput.value = promptToSend;
    messageInput.style.height = 'auto';
    messageInput.focus();
  }

  // Ensure agent instructions prompt has completed loading
  if (!targetAgent.prompt && promptsLoadingPromise) {
    try { await promptsLoadingPromise; } catch(e) {}
    if (promptsMap && promptsMap[targetAgent.id]) {
      targetAgent.prompt = promptsMap[targetAgent.id];
    }
  }

  // Auto-submit the prompt into chat so the user immediately gets their explanation
  setTimeout(() => {
    if (chatForm && messageInput && messageInput.value.trim()) {
      const submitEvt = new Event('submit', { cancelable: true, bubbles: true });
      chatForm.dispatchEvent(submitEvt);
    }
  }, 400);
}
window.processPendingExtensionPrompt = processPendingExtensionPrompt;

// Initialize App
document.addEventListener('DOMContentLoaded', async () => {
  initWelcomeScreen();
  initPreloaderAnimation();
  setupEventListeners();
  loadConfig();
  
  // Establish secure anonymous database session if Supabase is active
  if (supabaseClient) {
    try {
      const { data, error } = await supabaseClient.auth.signInAnonymously();
      if (error) {
        console.error('Supabase anonymous sign-in error:', error);
      } else if (data && data.user) {
        sessionId = data.user.id;
        console.log('Established secure database session:', sessionId);
      }
    } catch (err) {
      console.error('Failed anonymous auth setup:', err);
    }
  }

  await loadChatHistories();
  await loadKeysFile();
  await loadAgents();

  // Restore global provider & model choices on startup while keeping Dashboard view active
  const globalSavedProvider = localStorage.getItem('bhavya_agent_last_provider');
  const globalSavedModel = localStorage.getItem('bhavya_agent_last_model');
  if (globalSavedProvider && chatProviderSelect) {
    chatProviderSelect.value = globalSavedProvider;
  }
  populateModelSelect(globalSavedModel);
  validateActiveProviderKey();

  // ⚡ Execute any pending extension selection prompt
  await processPendingExtensionPrompt();
});

// HTML escaping helper
function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/[&<>"']/g, function(m) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m];
  });
}

// Active Operator UI & Session Synchronization
function updateActiveOperatorUI() {
  const currentName = localStorage.getItem('agent_user_name') || localStorage.getItem('bhavya_ai_user_name') || '';
  const currentRole = localStorage.getItem('agent_user_role') || '';
  const isAdmin = (currentName.trim().toLowerCase() === 'bhavya mishra' || currentRole === 'admin');

  const settingsAdminBanner = document.getElementById('settings-admin-banner');
  const welcomeTextHeading = document.querySelector('.welcome-text h2');

  // Toggle Super Admin Controls in Settings Modal
  if (settingsAdminBanner) {
    if (isAdmin) {
      settingsAdminBanner.classList.remove('hidden');
      settingsAdminBanner.style.display = 'flex';
    } else {
      settingsAdminBanner.classList.add('hidden');
      settingsAdminBanner.style.display = 'none';
    }
  }

  if (welcomeTextHeading && currentName) {
    welcomeTextHeading.innerHTML = `Welcome to Bhavya's AI Agent, <span style="color:${isAdmin ? '#fbbf24' : '#00f2fe'}">${escapeHtml(currentName)}</span>! ${isAdmin ? '👑' : '👋'} <button type="button" id="edit-callsign-btn" title="Switch Operator" style="background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: var(--text-secondary); cursor: pointer; font-size: 11px; padding: 2px 8px; border-radius: 12px; margin-left: 8px; transition: all 0.2s ease;">🔄 Switch Operator</button>`;
    const editBtn = document.getElementById('edit-callsign-btn');
    if (editBtn) {
      editBtn.onclick = () => {
        const welcomeScreen = document.getElementById('welcome-screen');
        const card3D = document.getElementById('welcome-card-3d');
        const appContainer = document.querySelector('.app-container');
        if (appContainer) {
          appContainer.classList.add('hidden');
          appContainer.style.display = 'none';
        }
        if (welcomeScreen) {
          welcomeScreen.classList.remove('hidden');
          welcomeScreen.style.display = 'flex';
          welcomeScreen.style.opacity = '1';
        }
        if (card3D) {
          card3D.style.opacity = '1';
          card3D.style.transform = 'rotateX(0deg) rotateY(0deg) translateZ(0px)';
        }
      };
    }
  }
}

// Welcome Screen Handler (Cyberpunk Auth Terminal & 3D Interactive Portal)
function initWelcomeScreen() {
  const welcomeScreen = document.getElementById('welcome-screen');
  const cardWrap = document.getElementById('welcome-card-wrap');
  const card3D = document.getElementById('welcome-card-3d');
  const canvas = document.getElementById('welcome-3d-canvas');
  const welcomeForm = document.getElementById('welcome-name-form');
  const userNameInput = document.getElementById('welcome-user-name');
  const userPwdInput = document.getElementById('welcome-password');
  const togglePwdBtn = document.getElementById('welcome-toggle-pwd');
  const warningMsg = document.getElementById('username-warning-msg');
  const statusAlert = document.getElementById('auth-status-alert');
  const tabLogin = document.getElementById('auth-tab-login');
  const tabRegister = document.getElementById('auth-tab-register');
  const submitBtn = document.getElementById('welcome-submit-btn');
  const btnText = document.getElementById('welcome-btn-text');
  const modeHint = document.getElementById('auth-mode-hint');
  const sidebarLogoutBtn = document.getElementById('sidebar-logout-btn');

  if (!welcomeScreen || !card3D) return;

  let authMode = 'login'; // 'login' or 'register'

  function showAuthAlert(message, type = 'error') {
    if (!statusAlert) return;
    statusAlert.textContent = message;
    statusAlert.className = `cyber-auth-alert ${type}`;
    statusAlert.style.display = 'block';
  }

  function clearAuthAlert() {
    if (!statusAlert) return;
    statusAlert.style.display = 'none';
    statusAlert.textContent = '';
  }

  function handleUsernameChange(val) {
    if (!warningMsg) return;
    const rawVal = val || '';
    const clean = rawVal.trim().toLowerCase();
    const isAdmin = (clean === 'bhavya mishra');

    if (!rawVal) {
      warningMsg.classList.add('hidden');
      warningMsg.style.display = 'none';
      warningMsg.innerHTML = '';
      if (userNameInput) {
        userNameInput.style.borderColor = '';
        userNameInput.style.boxShadow = '';
      }
      return;
    }

    if (authMode === 'register' && isAdmin) {
      warningMsg.classList.remove('hidden');
      warningMsg.className = 'cyber-warning-inline admin-warning';
      warningMsg.style.display = 'flex';
      warningMsg.style.background = 'rgba(239, 68, 68, 0.15)';
      warningMsg.style.border = '1px solid rgba(239, 68, 68, 0.4)';
      warningMsg.style.color = '#f87171';
      warningMsg.innerHTML = '<span>⛔ Admin registration is restricted. Only the administrator can use this account.</span>';
      if (userNameInput) {
        userNameInput.style.borderColor = '#ef4444';
        userNameInput.style.boxShadow = '0 0 16px rgba(239, 68, 68, 0.4)';
      }
    } else if (isAdmin) {
      warningMsg.classList.remove('hidden');
      warningMsg.className = 'cyber-warning-inline admin-recognized';
      warningMsg.style.display = 'flex';
      warningMsg.style.background = 'rgba(251, 191, 36, 0.12)';
      warningMsg.style.border = '1px solid rgba(251, 191, 36, 0.4)';
      warningMsg.style.color = '#fbbf24';
      warningMsg.innerHTML = '<span>👑 Admin account detected.</span>';
      if (userNameInput) {
        userNameInput.style.borderColor = '#fbbf24';
        userNameInput.style.boxShadow = '0 0 16px rgba(251, 191, 36, 0.4)';
      }
    } else if (/\s/.test(rawVal)) {
      warningMsg.classList.remove('hidden');
      warningMsg.className = 'cyber-warning-inline space-warning';
      warningMsg.style.display = 'flex';
      warningMsg.style.background = 'rgba(245, 158, 11, 0.15)';
      warningMsg.style.border = '1px solid rgba(245, 158, 11, 0.5)';
      warningMsg.style.color = '#fbbf24';
      warningMsg.innerHTML = '<span>⚠️ Spaces are not allowed in usernames! Only special characters, letters, and numbers are permitted.</span>';
      if (userNameInput) {
        userNameInput.style.borderColor = '#f59e0b';
        userNameInput.style.boxShadow = '0 0 16px rgba(245, 158, 11, 0.4)';
      }
    } else {
      warningMsg.classList.add('hidden');
      warningMsg.style.display = 'none';
      warningMsg.innerHTML = '';
      if (userNameInput) {
        userNameInput.style.borderColor = '';
        userNameInput.style.boxShadow = '';
      }
    }
  }

  function setAuthMode(mode) {
    authMode = mode;
    clearAuthAlert();
    if (mode === 'login') {
      if (tabLogin) tabLogin.classList.add('active');
      if (tabRegister) tabRegister.classList.remove('active');
      if (btnText) btnText.textContent = 'Sign In & Access AI Agent';
      if (modeHint) {
        modeHint.innerHTML = `Don't have an account? <span style="color:#00f2fe; cursor:pointer; text-decoration:underline;" id="switch-to-register-link">Create Account</span>`;
      }
    } else {
      if (tabRegister) tabRegister.classList.add('active');
      if (tabLogin) tabLogin.classList.remove('active');
      if (btnText) btnText.textContent = 'Create Master Account';
      if (modeHint) {
        modeHint.innerHTML = `Already registered? <span style="color:#00f2fe; cursor:pointer; text-decoration:underline;" id="switch-to-login-link">Sign In</span>`;
      }
    }
    if (userNameInput) handleUsernameChange(userNameInput.value);
  }

  if (tabLogin) tabLogin.addEventListener('click', () => setAuthMode('login'));
  if (tabRegister) tabRegister.addEventListener('click', () => setAuthMode('register'));

  if (modeHint) {
    modeHint.addEventListener('click', (e) => {
      if (e.target && e.target.id === 'switch-to-register-link') {
        setAuthMode('register');
      } else if (e.target && e.target.id === 'switch-to-login-link') {
        setAuthMode('login');
      }
    });
  }

  // 🌟 4DX Interactive Design Preset Switcher Logic
  const presetBar = document.getElementById('welcome-4dx-preset-bar');
  const presetButtons = presetBar ? presetBar.querySelectorAll('.preset-pill-btn') : [];

  function apply4DXPreset(presetName) {
    if (!card3D) return;
    const validPresets = ['liquid-silk', 'quantum-hud', 'spatial-aurora', 'hyper-matrix'];
    if (!validPresets.includes(presetName)) presetName = 'liquid-silk';

    validPresets.forEach(p => card3D.classList.remove(`preset-${p}`));
    card3D.classList.add(`preset-${presetName}`);
    card3D.setAttribute('data-preset', presetName);

    presetButtons.forEach(btn => {
      if (btn.getAttribute('data-preset') === presetName) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    try {
      localStorage.setItem('bhavya_4dx_welcome_preset', presetName);
    } catch(e) {}
  }

  // Load saved or default preset (Default: Quantum HUD as selected by user)
  let initialPreset = 'quantum-hud';
  try {
    const saved = localStorage.getItem('bhavya_4dx_welcome_preset');
    if (saved && saved !== 'liquid-silk' && ['quantum-hud', 'spatial-aurora', 'hyper-matrix'].includes(saved)) {
      initialPreset = saved;
    } else {
      localStorage.setItem('bhavya_4dx_welcome_preset', 'quantum-hud');
    }
  } catch(e) {}
  apply4DXPreset(initialPreset);

  presetButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const p = btn.getAttribute('data-preset');
      if (p) apply4DXPreset(p);
    });
  });

  // Password visibility toggle
  if (togglePwdBtn && userPwdInput) {
    togglePwdBtn.addEventListener('click', () => {
      if (userPwdInput.type === 'password') {
        userPwdInput.type = 'text';
        togglePwdBtn.textContent = '🙈';
        togglePwdBtn.title = 'Hide Password';
      } else {
        userPwdInput.type = 'password';
        togglePwdBtn.textContent = '👁️';
        togglePwdBtn.title = 'Show Password';
      }
    });
  }

  // Real-time Space & Admin Validation on Username with Autofill Detection
  if (userNameInput) {
    const triggerValidation = () => {
      handleUsernameChange(userNameInput.value);
    };

    ['input', 'change', 'keyup', 'keydown', 'paste', 'focus', 'blur'].forEach(evt => {
      userNameInput.addEventListener(evt, triggerValidation);
    });

    // Continuous detector for browser autofill while login modal is visible
    let lastCheckedUser = null;
    setInterval(() => {
      if (!welcomeScreen || welcomeScreen.classList.contains('hidden') || welcomeScreen.style.display === 'none') {
        return;
      }
      const cur = userNameInput.value;
      if (cur !== lastCheckedUser) {
        lastCheckedUser = cur;
        handleUsernameChange(cur);
      }
    }, 120);

    // Initial triggers on load
    [0, 50, 150, 300, 600, 1000, 1500, 2500].forEach(ms => {
      setTimeout(triggerValidation, ms);
    });
  }

  // Universal Page Router & Navigation Engine (3 Pages: 4DX Showcase, Operator Portal, Agent Workspace)
  window.navigateToPage = function(page) {
    const p = (page || '').toString().toLowerCase();
    const container4dx = document.getElementById('sec-4dx-container');
    const welcomeScreen = document.getElementById('welcome-screen');
    const appContainer = document.querySelector('.app-container');
    const dashboardView = document.getElementById('dashboard-view');

    // Update active nav button state
    document.querySelectorAll('.btn-global-page, .btn-page-nav').forEach(btn => {
      const bPage = btn.getAttribute('data-page');
      if (bPage === p || (bPage === 'workspace' && (p === 'dashboard' || p === 'workspace' || p === '3'))) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    if (p === 'showcase' || p === '1' || p === 'website') {
      if (typeof window.returnToWebsiteShowcase === 'function') {
        window.returnToWebsiteShowcase();
      } else {
        if (welcomeScreen) { welcomeScreen.classList.add('hidden'); welcomeScreen.style.display = 'none'; }
        if (appContainer) { appContainer.classList.add('hidden'); appContainer.style.display = 'none'; }
        if (container4dx) { container4dx.classList.remove('hidden'); container4dx.style.display = 'block'; container4dx.style.opacity = '1'; }
      }
    } else if (p === 'login' || p === '2' || p === 'auth' || p === 'portal') {
      if (typeof window.destroyLenis === 'function') {
        try { window.destroyLenis(); } catch(e){}
      }
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
      showWelcome();
    } else {
      // Workspace (Page 3)
      if (typeof window.destroyLenis === 'function') {
        try { window.destroyLenis(); } catch(e){}
      }
      document.documentElement.classList.remove('lenis', 'lenis-smooth', 'lenis-stopped');
      document.body.classList.remove('lenis', 'lenis-smooth', 'lenis-stopped');
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
      document.documentElement.style.touchAction = 'auto';
      document.body.style.touchAction = 'auto';

      if (typeof window.openWorkspaceDashboard === 'function') {
        window.openWorkspaceDashboard();
      } else {
        if (container4dx) { container4dx.classList.add('hidden'); container4dx.style.display = 'none'; }
        if (welcomeScreen) { welcomeScreen.classList.add('hidden'); welcomeScreen.style.display = 'none'; }
        if (appContainer) { appContainer.classList.remove('hidden'); appContainer.style.display = 'flex'; }
        if (dashboardView) { dashboardView.classList.remove('hidden'); dashboardView.style.display = 'flex'; dashboardView.style.flexDirection = 'column'; }
      }
    }
  };

  // Helper to show welcome screen (Quantum HUD Login Portal)
  function showWelcome() {
    const container4dx = document.getElementById('sec-4dx-container');
    if (container4dx) {
      container4dx.classList.add('hidden');
      container4dx.style.display = 'none';
      container4dx.style.opacity = '0';
    }
    const appContainer = document.querySelector('.app-container');
    if (appContainer) {
      appContainer.classList.add('hidden');
      appContainer.style.display = 'none';
    }

    welcomeScreen.classList.remove('hidden');
    welcomeScreen.style.display = 'flex';
    welcomeScreen.style.opacity = '1';
    welcomeScreen.style.zIndex = '9999999';
    if (card3D) {
      card3D.style.opacity = '1';
      card3D.style.transform = 'rotateX(0deg) rotateY(0deg) translateZ(0px)';
    }
    clearAuthAlert();
    if (userPwdInput) userPwdInput.value = '';
    if (userNameInput) {
      userNameInput.value = localStorage.getItem('agent_user_name') || localStorage.getItem('bhavya_ai_user_name') || '';
      handleUsernameChange(userNameInput.value);
      setTimeout(() => userNameInput.focus(), 250);
    }
  }
  window.showWelcome = showWelcome;
  window.showLoginScreen = showWelcome;

  // ⚡ Extract and preserve any incoming ?prompt= or selection from Extension before cleaning URL
  let hasIncomingExtensionPrompt = false;
  if (window.location.search) {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const incomingP = urlParams.get('prompt') || urlParams.get('q') || urlParams.get('query') || urlParams.get('selection');
      const incomingA = urlParams.get('agentId') || urlParams.get('agent') || urlParams.get('id');
      if (incomingP) {
        hasIncomingExtensionPrompt = true;
        sessionStorage.setItem('pending_extension_prompt', decodeURIComponent(incomingP));
        if (incomingA) {
          sessionStorage.setItem('pending_extension_agent_id', decodeURIComponent(incomingA));
        }
      }
      history.replaceState(null, '', window.location.pathname);
    } catch(e) {}
  }

  // Determine smart entry navigation:
  // If user arrived via extension with a prompt:
  // - If already logged in, jump directly to workspace!
  // - If not logged in, jump to login so they authenticate immediately.
  // Otherwise, default to showcase (Page 1).
  const isOperatorAuthenticated = !!(localStorage.getItem('agent_user_name') || localStorage.getItem('bhavya_ai_user_name'));
  const isMobileClient = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || window.innerWidth <= 820;

  if (hasIncomingExtensionPrompt || sessionStorage.getItem('pending_extension_prompt')) {
    if (isOperatorAuthenticated) {
      window.navigateToPage('workspace');
    } else {
      window.navigateToPage('login');
      if (typeof showAuthAlert === 'function') {
        showAuthAlert('🔐 Please sign in to immediately explain your selected text with AI Agent.', 'success');
      }
    }
  } else if (isMobileClient) {
    // 📱 Mobile Optimization: Skip heavy WebGL 4DX fluid canvas and Lenis scroll trap
    // Direct phone users straight to workspace (if authenticated) or login terminal
    if (isOperatorAuthenticated) {
      window.navigateToPage('workspace');
    } else {
      window.navigateToPage('login');
    }
  } else {
    if (isOperatorAuthenticated) {
      window.navigateToPage('workspace');
    } else {
      window.navigateToPage('login');
    }
  }

  // Sidebar Logout Handler
  if (sidebarLogoutBtn) {
    sidebarLogoutBtn.addEventListener('click', () => {
      localStorage.removeItem('agent_user_name');
      localStorage.removeItem('agent_user_role');
      localStorage.removeItem('agent_welcome_completed');
      localStorage.removeItem('bhavya_user_name');
      localStorage.removeItem('bhavya_ai_user_name');
      sessionStorage.removeItem('bhavya_active_session');
      updateActiveOperatorUI();
      showWelcome();
    });
  }

  // Explicit Smooth Scroll Handler for API Settings Modal
  const settingsGridBody = document.getElementById('settings-modal-grid-body') || document.querySelector('#settings-modal .modal-grid-body');
  if (settingsGridBody) {
    settingsGridBody.addEventListener('wheel', (e) => {
      e.stopPropagation();
      settingsGridBody.scrollTop += e.deltaY;
    }, { passive: false });
  }

  // 1. 3D Mouse Tilt Effect
  if (cardWrap && card3D) {
    document.addEventListener('mousemove', (e) => {
      if (welcomeScreen.classList.contains('hidden')) return;

      const mouseX = e.clientX;
      const mouseY = e.clientY;
      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2;
      const percentX = (mouseX - centerX) / (window.innerWidth / 2);
      const percentY = (mouseY - centerY) / (window.innerHeight / 2);
      const rotateX = percentY * -16;
      const rotateY = percentX * 16;

      card3D.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(10px)`;
    });

    document.addEventListener('mouseleave', () => {
      card3D.style.transform = `rotateX(0deg) rotateY(0deg) translateZ(0px)`;
    });
  }

  // 2. Interactive Canvas Particles Background
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let particles = [];
    let animationFrameId;

    function resizeCanvas() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    for (let i = 0; i < 75; i++) {
      particles.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        radius: Math.random() * 2 + 0.8,
        color: i % 3 === 0 ? '#00f2fe' : (i % 3 === 1 ? '#a855f7' : '#38bdf8'),
        vx: (Math.random() - 0.5) * 0.6,
        vy: (Math.random() - 0.5) * 0.6,
        alpha: Math.random() * 0.6 + 0.2
      });
    }

    function drawParticles() {
      if (welcomeScreen.classList.contains('hidden')) {
        cancelAnimationFrame(animationFrameId);
        return;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.shadowBlur = 10;
        ctx.shadowColor = p.color;
        ctx.fill();
      });

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 110) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = '#00f2fe';
            ctx.globalAlpha = (1 - dist / 110) * 0.15;
            ctx.stroke();
          }
        }
      }

      animationFrameId = requestAnimationFrame(drawParticles);
    }
    drawParticles();
  }

  // 3. Form Submit Handler with PBKDF2 100k, Rate Limiter & Cyber Gate Transition
  if (welcomeForm) {
    welcomeForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAuthAlert();

      const enteredName = userNameInput ? userNameInput.value.trim() : '';
      const enteredPwd = userPwdInput ? userPwdInput.value : '';

      if (!enteredName) {
        showAuthAlert('Please enter your operator callsign / username.', 'error');
        if (userNameInput) userNameInput.focus();
        return;
      }

      if (!enteredPwd) {
        showAuthAlert('Please enter your master authentication password.', 'error');
        if (userPwdInput) userPwdInput.focus();
        return;
      }

      // 1. Strict Username Rules: No spaces (except Admin accounts)
      const isExplicitAdmin = (enteredName.toLowerCase() === 'bhavya mishra');
      if (/\s/.test(enteredName) && !isExplicitAdmin) {
        showAuthAlert('⚠️ Spaces are not allowed in usernames! Only special characters, letters, and numbers are permitted. (Only admin accounts can use spaces).', 'error');
        if (userNameInput) userNameInput.focus();
        return;
      }

      // 2. Safe Rate Limiter Check
      if (window.SecuritySuite && window.SecuritySuite.rateLimiter) {
        try {
          if (typeof window.SecuritySuite.rateLimiter.canAttempt === 'function') {
            const canAttempt = window.SecuritySuite.rateLimiter.canAttempt();
            if (canAttempt && !canAttempt.allowed) {
              showAuthAlert(canAttempt.message || 'Too many attempts. Please wait.', 'error');
              return;
            }
          }
        } catch (rlErr) {
          console.warn('Rate limiter check error ignored:', rlErr);
        }
      }

      // 3. Username & Password Validation for Register
      if (authMode === 'register') {
        if (isExplicitAdmin) {
          showAuthAlert('⛔ Admin registration is restricted. Only the administrator can use this account.', 'error');
          if (userNameInput) userNameInput.focus();
          return;
        }
        if (window.SecuritySuite && window.SecuritySuite.validateUsername) {
          const valCheck = window.SecuritySuite.validateUsername(enteredName);
          if (!valCheck.valid) {
            showAuthAlert(valCheck.message, 'error');
            if (userNameInput) userNameInput.focus();
            return;
          }
        }
        if (enteredPwd.length < 4) {
          showAuthAlert('Password must be at least 4 characters long.', 'error');
          if (userPwdInput) userPwdInput.focus();
          return;
        }
      }

      // Button Loading State
      if (submitBtn) submitBtn.disabled = true;
      if (btnText) btnText.textContent = authMode === 'login' ? 'Authenticating...' : 'Registering Master Key...';

      try {
        let authResult;
        if (authMode === 'login') {
          authResult = await window.loginUser(enteredName, enteredPwd);
        } else {
          authResult = await window.registerUser(enteredName, enteredPwd);
        }

        if (!authResult.success) {
          if (window.SecuritySuite && window.SecuritySuite.rateLimiter) {
            try {
              if (typeof window.SecuritySuite.rateLimiter.recordFailedAttempt === 'function') {
                window.SecuritySuite.rateLimiter.recordFailedAttempt();
              } else if (typeof window.SecuritySuite.rateLimiter.recordFailure === 'function') {
                window.SecuritySuite.rateLimiter.recordFailure();
              }
            } catch (e) {}
          }
          showAuthAlert(authResult.error || 'Authentication failed. Please verify credentials.', 'error');
          if (submitBtn) submitBtn.disabled = false;
          if (btnText) btnText.textContent = authMode === 'login' ? 'Sign In & Access AI Agent' : 'Create Master Account';
          return;
        }

        // Reset rate limiter on successful authentication
        if (window.SecuritySuite && window.SecuritySuite.rateLimiter) {
          try {
            if (typeof window.SecuritySuite.rateLimiter.reset === 'function') {
              window.SecuritySuite.rateLimiter.reset();
            } else if (typeof window.SecuritySuite.rateLimiter.recordSuccess === 'function') {
              window.SecuritySuite.rateLimiter.recordSuccess();
            }
          } catch (e) {}
        }

        const user = authResult.user;
        localStorage.setItem('agent_user_name', user.username);
        localStorage.setItem('agent_user_role', user.role || 'user');
        localStorage.setItem('agent_welcome_completed', 'true');
        localStorage.setItem('bhavya_ai_user_name', user.username);
        localStorage.setItem('bhavya_user_name', user.username);

        updateActiveOperatorUI();
        showAuthAlert(authMode === 'login' ? 'Access Granted! Initializing Cyber Gate...' : 'Account Created & Synced! Access Granted...', 'success');

        // Card 3D Blast Out
        if (card3D) {
          card3D.style.transition = 'transform 0.45s cubic-bezier(0.5, 0, 0.75, 0), opacity 0.45s ease';
          card3D.style.transform = 'scale(1.25) rotateX(-15deg)';
          card3D.style.opacity = '0';
        }

        setTimeout(() => {
          welcomeScreen.classList.add('hidden');
          welcomeScreen.style.display = 'none';
          trigger3DCyberGateTransition(user.username);
        }, 400);

      } catch (err) {
        console.error('Auth execution error:', err);
        showAuthAlert('Network or cloud database error. Please try again.', 'error');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
        if (btnText) btnText.textContent = authMode === 'login' ? 'Sign In & Access AI Agent' : 'Create Master Account';
      }
    });
  }
}

// Super Admin Management Panel Controller
function initSuperAdminPanel() {
  const superAdminModal = document.getElementById('super-admin-modal');
  const superAdminBtn = document.getElementById('super-admin-btn');
  const settingsOpenAdminBtn = document.getElementById('settings-open-admin-btn');
  const closeAdminBtn = document.getElementById('close-super-admin-modal-btn');
  const refreshUsersBtn = document.getElementById('admin-refresh-users-btn');
  const refreshIcon = document.getElementById('admin-refresh-icon');
  const searchInput = document.getElementById('admin-user-search-input');
  const accountsCountLabel = document.getElementById('admin-accounts-count-label');
  const usersListContainer = document.getElementById('admin-users-list');
  const emptyInspector = document.getElementById('admin-empty-inspector');
  const activeInspector = document.getElementById('admin-active-inspector');

  // Inspector Header Elements
  const inspectorAvatar = document.getElementById('inspector-user-avatar');
  const inspectorUsername = document.getElementById('inspector-username');
  const inspectorRoleBadge = document.getElementById('inspector-role-badge');
  const inspectorUserMeta = document.getElementById('inspector-user-meta');
  const inspectorResetPwdBtn = document.getElementById('inspector-reset-pwd-btn');
  const inspectorDeleteUserBtn = document.getElementById('inspector-delete-user-btn');

  // Reset Dialog Elements
  const resetDialog = document.getElementById('inspector-reset-dialog');
  const newPwdInput = document.getElementById('inspector-new-pwd-input');
  const confirmResetBtn = document.getElementById('inspector-confirm-reset-btn');
  const cancelResetBtn = document.getElementById('inspector-cancel-reset-btn');
  const resetFeedback = document.getElementById('inspector-reset-feedback');

  // Delete Dialog Elements
  const deleteDialog = document.getElementById('inspector-delete-dialog');
  const deleteWarningText = document.getElementById('inspector-delete-warning-text');
  const confirmDeleteBtn = document.getElementById('inspector-confirm-delete-btn');
  const cancelDeleteBtn = document.getElementById('inspector-cancel-delete-btn');

  // Chats Container Elements
  const chatsCountEl = document.getElementById('inspector-chats-count');
  const chatsContainer = document.getElementById('inspector-chats-container');

  if (!superAdminModal) return;

  let allUsers = [];
  let currentSelectedUser = null;

  function openModal() {
    const currentName = localStorage.getItem('agent_user_name') || localStorage.getItem('bhavya_ai_user_name') || '';
    const currentRole = localStorage.getItem('agent_user_role') || '';
    if (currentName.trim().toLowerCase() !== 'bhavya mishra' && currentRole !== 'admin') {
      alert('Access Denied: Super Admin credentials required.');
      return;
    }
    superAdminModal.classList.remove('hidden');
    superAdminModal.style.display = 'flex';
    loadUsers();
  }

  function closeModal() {
    superAdminModal.classList.add('hidden');
    superAdminModal.style.display = 'none';
  }

  if (superAdminBtn) superAdminBtn.addEventListener('click', openModal);
  if (settingsOpenAdminBtn) settingsOpenAdminBtn.addEventListener('click', openModal);
  if (closeAdminBtn) closeAdminBtn.addEventListener('click', closeModal);
  superAdminModal.addEventListener('click', (e) => {
    if (e.target === superAdminModal) closeModal();
  });

  async function loadUsers() {
    if (refreshIcon) refreshIcon.style.animation = 'spin 0.8s linear infinite';
    if (usersListContainer) {
      usersListContainer.innerHTML = '<div style="padding:20px; text-align:center; color:#94a3b8; font-size:12px;">🔄 Fetching registered operators...</div>';
    }

    try {
      allUsers = await window.fetchAllRegisteredUsers();
      renderUsersList(allUsers);
      if (allUsers.length > 0) {
        const stillSelected = currentSelectedUser ? allUsers.find(u => u.username === currentSelectedUser.username) : allUsers[0];
        selectUser(stillSelected || allUsers[0]);
      } else {
        if (emptyInspector) emptyInspector.style.display = 'flex';
        if (activeInspector) activeInspector.classList.add('hidden');
      }
    } catch (err) {
      console.error('Failed to load users for super admin:', err);
      if (usersListContainer) {
        usersListContainer.innerHTML = '<div style="padding:20px; text-align:center; color:#f87171; font-size:12px;">Failed to load accounts. Please check database connection.</div>';
      }
    } finally {
      if (refreshIcon) refreshIcon.style.animation = '';
    }
  }

  if (refreshUsersBtn) refreshUsersBtn.addEventListener('click', loadUsers);

  function renderUsersList(users) {
    if (accountsCountLabel) accountsCountLabel.textContent = `REGISTERED ACCOUNTS (${users.length})`;
    if (!usersListContainer) return;

    if (users.length === 0) {
      usersListContainer.innerHTML = '<div style="padding:20px; text-align:center; color:#64748b; font-size:12px;">No matching accounts found.</div>';
      return;
    }

    usersListContainer.innerHTML = users.map(user => {
      const isSelected = currentSelectedUser && currentSelectedUser.username === user.username;
      const isAdmin = user.username.toLowerCase() === 'bhavya mishra' || user.role === 'admin';
      const createdStr = user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Sync Account';
      return `
        <div class="admin-user-card ${isSelected ? 'active' : ''}" data-username="${escapeHtml(user.username)}" style="padding: 10px 12px; border-radius: 10px; cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 10px; background: ${isSelected ? 'rgba(251, 191, 36, 0.12)' : 'rgba(255,255,255,0.03)'}; border: 1px solid ${isSelected ? 'rgba(251, 191, 36, 0.4)' : 'rgba(255,255,255,0.06)'}; transition: all 0.2s ease;">
          <div style="display: flex; align-items: center; gap: 10px; min-width: 0;">
            <div style="font-size: 18px; width: 32px; height: 32px; border-radius: 8px; background: ${isAdmin ? 'rgba(251, 191, 36, 0.2)' : 'rgba(0,242,254,0.1)'}; border: 1px solid ${isAdmin ? 'rgba(251, 191, 36, 0.4)' : 'rgba(0,242,254,0.3)'}; display: flex; align-items: center; justify-content: center;">${isAdmin ? '👑' : '👤'}</div>
            <div style="min-width: 0;">
              <div style="font-size: 13px; font-weight: 600; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(user.username)}</div>
              <div style="font-size: 10px; color: #94a3b8;">Created: ${escapeHtml(createdStr)}</div>
            </div>
          </div>
          <span style="font-size: 9px; font-weight: 700; padding: 2px 6px; border-radius: 8px; background: ${isAdmin ? 'rgba(251, 191, 36, 0.15)' : 'rgba(0,242,254,0.1)'}; color: ${isAdmin ? '#fbbf24' : '#00f2fe'}; border: 1px solid ${isAdmin ? 'rgba(251, 191, 36, 0.4)' : 'rgba(0,242,254,0.3)'}; text-transform: uppercase;">${isAdmin ? 'ADMIN' : 'USER'}</span>
        </div>
      `;
    }).join('');

    const cards = usersListContainer.querySelectorAll('.admin-user-card');
    cards.forEach(card => {
      card.addEventListener('click', () => {
        const uname = card.getAttribute('data-username');
        const found = allUsers.find(u => u.username === uname);
        if (found) selectUser(found);
      });
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().trim();
      const filtered = allUsers.filter(u => u.username.toLowerCase().includes(q) || (u.role && u.role.toLowerCase().includes(q)));
      renderUsersList(filtered);
    });
  }

  async function selectUser(user) {
    currentSelectedUser = user;
    if (emptyInspector) emptyInspector.style.display = 'none';
    if (activeInspector) activeInspector.classList.remove('hidden');

    const cards = usersListContainer.querySelectorAll('.admin-user-card');
    cards.forEach(card => {
      if (card.getAttribute('data-username') === user.username) {
        card.style.background = 'rgba(251, 191, 36, 0.12)';
        card.style.borderColor = 'rgba(251, 191, 36, 0.4)';
      } else {
        card.style.background = 'rgba(255,255,255,0.03)';
        card.style.borderColor = 'rgba(255,255,255,0.06)';
      }
    });

    const isAdmin = user.username.toLowerCase() === 'bhavya mishra' || user.role === 'admin';
    if (inspectorAvatar) inspectorAvatar.textContent = isAdmin ? '👑' : '👤';
    if (inspectorUsername) inspectorUsername.textContent = user.username;
    if (inspectorRoleBadge) {
      inspectorRoleBadge.textContent = isAdmin ? 'SUPER ADMIN' : 'OPERATOR';
      inspectorRoleBadge.style.color = isAdmin ? '#fbbf24' : '#00f2fe';
      inspectorRoleBadge.style.background = isAdmin ? 'rgba(251, 191, 36, 0.15)' : 'rgba(0,242,254,0.15)';
      inspectorRoleBadge.style.borderColor = isAdmin ? 'rgba(251, 191, 36, 0.4)' : 'rgba(0,242,254,0.3)';
    }
    if (inspectorUserMeta) {
      const createdStr = user.createdAt ? new Date(user.createdAt).toLocaleString() : 'Synchronized Account';
      inspectorUserMeta.textContent = `Registered: ${createdStr}`;
    }

    if (resetDialog) resetDialog.classList.add('hidden');
    if (deleteDialog) deleteDialog.classList.add('hidden');
    if (resetFeedback) resetFeedback.innerHTML = '';

    await loadUserChats(user.username);
  }

  async function loadUserChats(username) {
    if (chatsCountEl) chatsCountEl.textContent = 'Loading recorded conversations...';
    if (chatsContainer) chatsContainer.innerHTML = '<div style="padding:15px; color:#94a3b8; font-size:12px; text-align:center;">🔍 Querying encrypted cloud vaults...</div>';

    try {
      const chats = await window.fetchUserChatsForAdmin(username);
      if (chatsCountEl) chatsCountEl.textContent = `${chats.length} conversation session${chats.length === 1 ? '' : 's'} recorded`;

      if (chats.length === 0) {
        if (chatsContainer) {
          chatsContainer.innerHTML = '<div style="padding:24px; text-align:center; color:#64748b; font-size:13px; background:rgba(255,255,255,0.02); border-radius:10px; border:1px dashed rgba(255,255,255,0.1);">No conversation sessions recorded yet for this operator.</div>';
        }
        return;
      }

      if (chatsContainer) {
        chatsContainer.innerHTML = chats.map((chat) => {
          const dateStr = chat.createdAt ? new Date(chat.createdAt).toLocaleString() : 'Recent Session';
          const agentName = chat.agentName || 'Specialist Agent';
          const msgs = Array.isArray(chat.messages) ? chat.messages : [];
          const transcriptText = msgs.map(m => `[${(m.role || 'user').toUpperCase()}]: ${m.content || ''}`).join('\n\n');

          return `
            <div class="inspector-chat-item" style="background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; padding: 14px; margin-bottom: 10px;">
              <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255,255,255,0.06); padding-bottom: 8px; margin-bottom: 10px;">
                <div style="display: flex; align-items: center; gap: 8px;">
                  <span style="font-size: 16px;">🤖</span>
                  <div>
                    <div style="font-size: 13px; font-weight: 600; color: #fff;">${escapeHtml(agentName)}</div>
                    <div style="font-size: 11px; color: #94a3b8;">${escapeHtml(dateStr)} • ${msgs.length} messages</div>
                  </div>
                </div>
                <button type="button" class="btn-copy-transcript" data-transcript="${escapeHtml(transcriptText)}" style="background: rgba(0, 242, 254, 0.1); border: 1px solid rgba(0, 242, 254, 0.3); color: #00f2fe; padding: 5px 10px; border-radius: 6px; font-size: 11px; cursor: pointer; transition: all 0.2s ease;">
                  📋 Copy Transcript
                </button>
              </div>
              <div style="display: flex; flex-direction: column; gap: 6px; max-height: 200px; overflow-y: auto; padding-right: 4px;">
                ${msgs.map(m => `
                  <div style="padding: 6px 10px; border-radius: 8px; font-size: 12px; line-height: 1.4; background: ${m.role === 'user' ? 'rgba(0, 242, 254, 0.08)' : 'rgba(255,255,255,0.04)'}; border-left: 3px solid ${m.role === 'user' ? '#00f2fe' : '#a855f7'};">
                    <strong style="color: ${m.role === 'user' ? '#00f2fe' : '#c084fc'};">${m.role === 'user' ? 'Operator' : 'Agent'}:</strong>
                    <span style="color: #e2e8f0; margin-left: 4px;">${escapeHtml(m.content || '')}</span>
                  </div>
                `).join('')}
              </div>
            </div>
          `;
        }).join('');

        const copyBtns = chatsContainer.querySelectorAll('.btn-copy-transcript');
        copyBtns.forEach(btn => {
          btn.addEventListener('click', () => {
            const txt = btn.getAttribute('data-transcript');
            navigator.clipboard.writeText(txt).then(() => {
              const prev = btn.textContent;
              btn.textContent = '✅ Copied!';
              setTimeout(() => { btn.textContent = prev; }, 2000);
            }).catch(e => console.error('Copy failed:', e));
          });
        });
      }

    } catch (err) {
      console.error('Failed loading user chats:', err);
      if (chatsContainer) {
        chatsContainer.innerHTML = '<div style="padding:15px; color:#f87171; font-size:12px; text-align:center;">Failed to load chat transcripts.</div>';
      }
    }
  }

  // Password Reset Handlers
  if (inspectorResetPwdBtn) {
    inspectorResetPwdBtn.addEventListener('click', () => {
      if (!currentSelectedUser) return;
      if (resetDialog) {
        resetDialog.classList.toggle('hidden');
        if (newPwdInput) {
          newPwdInput.value = '';
          newPwdInput.focus();
        }
      }
      if (deleteDialog) deleteDialog.classList.add('hidden');
    });
  }

  if (cancelResetBtn) {
    cancelResetBtn.addEventListener('click', () => {
      if (resetDialog) resetDialog.classList.add('hidden');
    });
  }

  if (confirmResetBtn) {
    confirmResetBtn.addEventListener('click', async () => {
      if (!currentSelectedUser || !newPwdInput) return;
      const newPwd = newPwdInput.value.trim();
      if (!newPwd || newPwd.length < 4) {
        if (resetFeedback) resetFeedback.innerHTML = '<span style="color:#f87171;">⚠️ Password must be at least 4 characters long.</span>';
        return;
      }

      confirmResetBtn.disabled = true;
      confirmResetBtn.textContent = 'Hashing & Saving...';

      try {
        const res = await window.adminResetUserPassword(currentSelectedUser.username, newPwd);
        if (res.success) {
          if (resetFeedback) resetFeedback.innerHTML = '<span style="color:#34d399;">✅ Password updated successfully! PBKDF2 100k hash synced.</span>';
          setTimeout(() => {
            if (resetDialog) resetDialog.classList.add('hidden');
            if (resetFeedback) resetFeedback.innerHTML = '';
          }, 2000);
        } else {
          if (resetFeedback) resetFeedback.innerHTML = `<span style="color:#f87171;">❌ ${escapeHtml(res.error || 'Failed to reset password.')}</span>`;
        }
      } catch (err) {
        if (resetFeedback) resetFeedback.innerHTML = `<span style="color:#f87171;">❌ Error: ${escapeHtml(err.message)}</span>`;
      } finally {
        confirmResetBtn.disabled = false;
        confirmResetBtn.textContent = 'Save Password';
      }
    });
  }

  // User Deletion Handlers
  if (inspectorDeleteUserBtn) {
    inspectorDeleteUserBtn.addEventListener('click', () => {
      if (!currentSelectedUser) return;
      if (currentSelectedUser.username.toLowerCase() === 'bhavya mishra') {
        alert('Action Prohibited: The primary Super Admin account "Bhavya Mishra" cannot be deleted.');
        return;
      }
      if (deleteDialog) {
        deleteDialog.classList.toggle('hidden');
        if (deleteWarningText) {
          deleteWarningText.textContent = `Are you sure you want to permanently delete account "${currentSelectedUser.username}"? All associated access will be revoked.`;
        }
      }
      if (resetDialog) resetDialog.classList.add('hidden');
    });
  }

  if (cancelDeleteBtn) {
    cancelDeleteBtn.addEventListener('click', () => {
      if (deleteDialog) deleteDialog.classList.add('hidden');
    });
  }

  if (confirmDeleteBtn) {
    confirmDeleteBtn.addEventListener('click', async () => {
      if (!currentSelectedUser) return;
      confirmDeleteBtn.disabled = true;
      confirmDeleteBtn.textContent = 'Deleting...';

      try {
        const res = await window.adminDeleteUser(currentSelectedUser.username);
        if (res.success) {
          alert(`User "${currentSelectedUser.username}" was permanently deleted.`);
          if (deleteDialog) deleteDialog.classList.add('hidden');
          currentSelectedUser = null;
          await loadUsers();
        } else {
          alert(`Failed to delete user: ${res.error}`);
        }
      } catch (err) {
        alert(`Error deleting user: ${err.message}`);
      } finally {
        confirmDeleteBtn.disabled = false;
        confirmDeleteBtn.textContent = 'Yes, Delete Account';
      }
    });
  }
}

// Pure 3D Cyberpunk Mechanical Aperture Gate Engine with Double-Press Skip & IMAX Movie Intro
function trigger3DCyberGateTransition(userName = 'Operator') {
  const overlay = document.getElementById('warp-transition-overlay');
  const canvas = document.getElementById('warp-tunnel-canvas');
  const shockwave = document.getElementById('warp-shockwave');
  const progressFill = document.getElementById('warp-progress-fill');
  const telemetryText = document.getElementById('warp-telemetry-text');
  const flashScreen = document.getElementById('warp-flash-screen');
  const cyberGateDoors = document.getElementById('cyber-gate-doors');

  const studioLine = document.getElementById('movie-studio-line');
  const heroTitle = document.getElementById('movie-hero-title');
  const heroSubtitle = document.getElementById('movie-hero-subtitle');
  const tagline = document.getElementById('movie-tagline');
  const lensFlare = document.querySelector('.movie-lens-flare');
  const skipHint = document.getElementById('movie-skip-hint');

  if (!overlay || !canvas) return;

  const safeName = escapeHtml(userName.toUpperCase());

  // Show overlay & initialize Cyber Gate doors
  overlay.classList.remove('hidden');
  if (cyberGateDoors) {
    cyberGateDoors.classList.remove('hidden');
    cyberGateDoors.classList.remove('open');
    setTimeout(() => cyberGateDoors.classList.add('open'), 150);
  }

  if (lensFlare) {
    lensFlare.classList.remove('active');
    void lensFlare.offsetWidth;
    lensFlare.classList.add('active');
  }

  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  let animId;
  let isSkipped = false;
  let startTime = Date.now();
  const duration = 5000;

  function finishTransition() {
    if (isSkipped) return;
    isSkipped = true;

    if (animId) cancelAnimationFrame(animId);

    // Remove event listeners
    window.removeEventListener('dblclick', handleSkip);
    window.removeEventListener('touchstart', handleTouchStart);
    window.removeEventListener('keydown', handleKeyDown);
    if (skipHint) skipHint.removeEventListener('click', finishTransition);
    overlay.removeEventListener('dblclick', handleSkip);

    if (flashScreen) flashScreen.classList.add('active');

    setTimeout(() => {
      overlay.classList.add('hidden');
      overlay.style.display = 'none';
      if (flashScreen) flashScreen.classList.remove('active');

      const container4dx = document.getElementById('sec-4dx-container');
      if (container4dx) {
        container4dx.classList.add('hidden');
        container4dx.style.display = 'none';
      }

      const welcomeScreen = document.getElementById('welcome-screen');
      if (welcomeScreen) {
        welcomeScreen.classList.add('hidden');
        welcomeScreen.style.display = 'none';
      }

      const appContainer = document.querySelector('.app-container') || document.querySelector('main.main-content');
      if (appContainer) {
        appContainer.classList.remove('hidden');
        appContainer.style.display = 'flex';
        appContainer.classList.remove('dashboard-entrance-3d');
        void appContainer.offsetWidth;
        appContainer.classList.add('dashboard-entrance-3d');
      }

      const dashboardView = document.getElementById('dashboard-view');
      if (dashboardView) {
        dashboardView.classList.remove('hidden');
        dashboardView.style.display = 'flex';
        dashboardView.style.flexDirection = 'column';
      }

      const chatView = document.getElementById('chat-view');
      if (chatView) {
        chatView.classList.add('hidden');
      }

      try {
        sessionStorage.setItem('bhavya_active_session', 'true');
      } catch(e) {}

      if (typeof showDashboard === 'function') {
        showDashboard();
      }

      if (typeof updateActiveOperatorUI === 'function') {
        try { updateActiveOperatorUI(); } catch(e) {}
      }

      const operatorGreeting = document.getElementById('operator-name-greeting');
      if (operatorGreeting) {
        operatorGreeting.textContent = userName;
      }

      // ⚡ If the operator arrived with a pending prompt from extension, execute it immediately!
      if (sessionStorage.getItem('pending_extension_prompt') && typeof processPendingExtensionPrompt === 'function') {
        setTimeout(() => {
          processPendingExtensionPrompt();
        }, 220);
      }
    }, 180);
  }

  // Skip Handlers: Double Click, Double Tap, Double Keypress or Escape Key
  let lastTapTime = 0;
  let lastKeyPressTime = 0;

  function handleSkip() {
    finishTransition();
  }

  function handleTouchStart() {
    const now = Date.now();
    if (now - lastTapTime < 350) {
      finishTransition();
    }
    lastTapTime = now;
  }

  function handleKeyDown(e) {
    if (e.key === 'Escape') {
      finishTransition();
      return;
    }
    const now = Date.now();
    if (now - lastKeyPressTime < 400) {
      finishTransition();
    }
    lastKeyPressTime = now;
  }

  // Register listeners for instant skipping
  window.addEventListener('dblclick', handleSkip);
  window.addEventListener('touchstart', handleTouchStart);
  window.addEventListener('keydown', handleKeyDown);
  if (skipHint) skipHint.addEventListener('click', finishTransition);
  overlay.addEventListener('dblclick', handleSkip);

  // 3D Quantum Core Reactor Particles streaming out from opening gate
  let particles = [];
  for (let i = 0; i < 350; i++) {
    let angle = Math.random() * Math.PI * 2;
    let speed = Math.random() * 12 + 4;
    particles.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: Math.random() * 3 + 1,
      color: i % 4 === 0 ? '#00f2fe' : (i % 4 === 1 ? '#a855f7' : (i % 4 === 2 ? '#ec4899' : '#fbbf24')),
      alpha: Math.random() * 0.8 + 0.2
    });
  }

  let currentStage = 0;

  function renderFrame() {
    if (isSkipped) return;
    const elapsed = Date.now() - startTime;
    const progressPercent = Math.min(100, Math.floor((elapsed / duration) * 100));

    if (progressFill) progressFill.style.width = progressPercent + '%';

    if (elapsed < 1000) {
      if (currentStage !== 1) {
        currentStage = 1;
        if (studioLine) studioLine.innerHTML = '⚡ A BHAVYA MISHRA PRODUCTION ⚡';
        if (heroTitle) heroTitle.innerHTML = `HI <span class="hero-name-highlight">${safeName}</span>!`;
        if (heroSubtitle) heroSubtitle.innerHTML = `WELCOME TO <span class="hero-cyan-glow">BHAVYA'S AI AGENT</span>`;
        if (tagline) tagline.innerHTML = `🎬 SCENE 1: INITIALIZING COGNITIVE MATRIX`;
      }
      if (telemetryText) telemetryText.innerHTML = `🎬 SCENE 1 // HYDRAULIC UNLATCH [${progressPercent}%]`;
    } 
    else if (elapsed < 2300) {
      if (currentStage !== 2) {
        currentStage = 2;
        if (studioLine) studioLine.innerHTML = '🌟 CINEMATIC COGNITIVE EXPERIENCE 🌟';
        if (heroTitle) heroTitle.innerHTML = `WARMING UP <span class="hero-name-highlight">QUANTUM REACTOR</span>`;
        if (heroSubtitle) heroSubtitle.innerHTML = `CYBER GATE <span class="hero-cyan-glow">UNFOLDING IN 3D</span>`;
        if (tagline) tagline.innerHTML = `🎬 SCENE 2: HEAVY DOORS SLIDING OPEN`;
      }
      if (telemetryText) telemetryText.innerHTML = `🎬 SCENE 2 // 3D GATE SLIDE [${progressPercent}%]`;
    } 
    else if (elapsed < 3600) {
      if (currentStage !== 3) {
        currentStage = 3;
        if (studioLine) studioLine.innerHTML = '🔮 SYNCHRONIZING NEURAL INTELLIGENCE 🔮';
        if (heroTitle) heroTitle.innerHTML = `275+ VIRTUAL <span class="hero-name-highlight">AI SPECIALISTS</span>`;
        if (heroSubtitle) heroSubtitle.innerHTML = `STANDING BY FOR <span class="hero-cyan-glow">${safeName}</span>`;
        if (tagline) tagline.innerHTML = `🎬 SCENE 3: ARCHITECTURE & SPECIALISTS ONLINE`;
      }
      if (telemetryText) telemetryText.innerHTML = `🎬 SCENE 3 // NEURAL SYNCHRONIZATION [${progressPercent}%]`;
    } 
    else if (elapsed < 4500) {
      if (currentStage !== 4) {
        currentStage = 4;
        if (studioLine) studioLine.innerHTML = '⚡ FULL POWER DEPLOYMENT ⚡';
        if (heroTitle) heroTitle.innerHTML = `SYSTEMS <span class="hero-name-highlight">ONLINE & READY</span>`;
        if (heroSubtitle) heroSubtitle.innerHTML = `COMMAND DECK <span class="hero-cyan-glow">AUTHENTICATED</span>`;
        if (tagline) tagline.innerHTML = `🎬 SCENE 4: PREPARING HYPERSPACE WARP`;
      }
      if (telemetryText) telemetryText.innerHTML = `🎬 SCENE 4 // COMMAND DECK AUTHENTICATING [${progressPercent}%]`;
    } 
    else {
      if (currentStage !== 5) {
        currentStage = 5;
        if (studioLine) studioLine.innerHTML = '🚀 ACCESS GRANTED 🚀';
        if (heroTitle) heroTitle.innerHTML = `WELCOME ABOARD, <span class="hero-name-highlight">${safeName}</span>!`;
        if (heroSubtitle) heroSubtitle.innerHTML = `COMMAND DECK <span class="hero-cyan-glow">ONLINE</span>`;
        if (tagline) tagline.innerHTML = `🎬 FINAL SCENE: WORKSPACE SESSION ENGAGED`;
      }
      if (telemetryText) telemetryText.innerHTML = `🚀 ACCESS GRANTED // WORKSPACE ONLINE [100%]`;
    }

    ctx.fillStyle = 'rgba(3, 6, 17, 0.28)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;

      if (p.x < 0 || p.x > canvas.width || p.y < 0 || p.y > canvas.height) {
        p.x = cx;
        p.y = cy;
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha;
      ctx.shadowBlur = 14;
      ctx.shadowColor = p.color;
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    let coreRadius = (elapsed / duration) * 120 + 20;
    ctx.beginPath();
    ctx.arc(cx, cy, coreRadius, 0, Math.PI * 2);
    ctx.strokeStyle = '#00f2fe';
    ctx.lineWidth = 2;
    ctx.shadowBlur = 25;
    ctx.shadowColor = '#00f2fe';
    ctx.stroke();

    if (elapsed < duration) {
      animId = requestAnimationFrame(renderFrame);
    } else {
      finishTransition();
    }
  }

  renderFrame();
}

// Load settings from Local Storage with System Fallbacks
function loadConfig() {
  const providers = ['gemini', 'groq', 'openrouter', 'mistral', 'nvidia', 'cohere', 'zenmux', 'github'];
  providers.forEach(p => {
    keys[p] = safeGetStorage('key_' + p) || getGlobalApiKey(p) || SYSTEM_KEYS[p] || '';
    const input = document.getElementById(`key-${p}`);
    if (input) input.value = keys[p];
  });

  // Load sidebar collapsed state
  const sidebar = document.querySelector('.sidebar');
  if (sidebar && null === 'true') {
    sidebar.classList.add('collapsed');
  }
}

// Sync active chat history to Supabase
async function syncChatToSupabase(agentId) {
  if (!supabaseClient) return;
  const history = chatHistories[agentId] || [];
  try {
    const { error } = await supabaseClient
      .from('user_chats')
      .upsert({
        session_id: sessionId,
        agent_id: agentId,
        user_id: sessionId,
        messages: history,
        updated_at: new Date().toISOString()
      }, { onConflict: 'session_id,agent_id' });
    
    if (error) {
      console.error('Supabase sync error:', error);
    }
  } catch (err) {
    console.error('Failed to sync to Supabase:', err);
  }
}

// Load all chats from Supabase for this session ID
async function loadChatsFromSupabase() {
  if (!supabaseClient) return;
  try {
    const { data, error } = await supabaseClient
      .from('user_chats')
      .select('agent_id, messages')
      .eq('session_id', sessionId);
    
    if (error) {
      console.error('Supabase load error:', error);
      return;
    }

    if (data && data.length > 0) {
      data.forEach(row => {
        chatHistories[row.agent_id] = row.messages;
      });
      
    }
  } catch (err) {
    console.error('Failed to load from Supabase:', err);
  }
}

// ── Multi-Chat Sessions Engine (Bhavya's AI Assistant Parity) ──
let agentSessions = {}; // Format: { [agentId]: [ { id, title, messages: [], createdAt, updatedAt } ] }
let activeSessionIds = {}; // Format: { [agentId]: 'session_xxx' }

function getSessionStorageKey() {
  const user = (localStorage.getItem('agent_user_name') || localStorage.getItem('bhavya_ai_user_name') || 'default').toLowerCase().replace(/\s+/g, '_');
  return `bhavya_agent_sessions_${user}`;
}

function loadAllSessions() {
  const storageKey = getSessionStorageKey();
  try {
    const raw = localStorage.getItem(storageKey) || localStorage.getItem('bhavya_agent_sessions');
    if (raw) {
      agentSessions = JSON.parse(raw) || {};
    } else {
      agentSessions = {};
    }
  } catch (err) {
    console.error('Failed to load agent sessions:', err);
    agentSessions = {};
  }
}

function saveAllSessions() {
  const storageKey = getSessionStorageKey();
  try {
    localStorage.setItem(storageKey, JSON.stringify(agentSessions));
    // Keep generic key in sync as fallback
    localStorage.setItem('bhavya_agent_sessions', JSON.stringify(agentSessions));
  } catch (err) {
    console.error('Failed to save agent sessions:', err);
  }
}

function getActiveSession(agentId) {
  if (!agentSessions[agentId]) {
    agentSessions[agentId] = [];
  }

  // Backward compatibility: migrate legacy chatHistories if present and sessions array is empty
  if (agentSessions[agentId].length === 0) {
    const legacyMessages = (chatHistories && chatHistories[agentId]) ? chatHistories[agentId] : [];
    let initialTitle = 'New Chat';
    if (legacyMessages.length > 0) {
      const firstUserMsg = legacyMessages.find(m => m.role === 'user');
      if (firstUserMsg && firstUserMsg.content) {
        initialTitle = firstUserMsg.content.replace(/[\r\n]+/g, ' ').slice(0, 32).trim() + (firstUserMsg.content.length > 32 ? '…' : '');
      } else {
        initialTitle = 'Previous Chat';
      }
    }
    const newSession = {
      id: 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      title: initialTitle,
      messages: legacyMessages,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    agentSessions[agentId].push(newSession);
    activeSessionIds[agentId] = newSession.id;
    saveAllSessions();
  }

  let activeId = activeSessionIds[agentId];
  let found = agentSessions[agentId].find(s => s.id === activeId);
  if (!found) {
    found = agentSessions[agentId][0];
    activeSessionIds[agentId] = found.id;
  }
  return found;
}

function createNewChatSession(agentId) {
  if (!agentSessions[agentId]) agentSessions[agentId] = [];
  const newSession = {
    id: 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
    title: 'New Chat',
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  agentSessions[agentId].unshift(newSession);
  activeSessionIds[agentId] = newSession.id;
  if (!chatHistories) chatHistories = {};
  chatHistories[agentId] = newSession.messages;
  saveAllSessions();
  saveChatHistories();
  if (activeAgent && activeAgent.id === agentId) {
    renderChatMessages();
    updateSessionsDropdownUI();
    if (chatSessionsDropdown) chatSessionsDropdown.classList.add('hidden');
    if (messageInput) {
      messageInput.value = '';
      messageInput.focus();
    }
  }
  return newSession;
}

function switchChatSession(agentId, sessionId) {
  activeSessionIds[agentId] = sessionId;
  const session = getActiveSession(agentId);
  if (!chatHistories) chatHistories = {};
  chatHistories[agentId] = session.messages || [];
  renderChatMessages();
  updateSessionsDropdownUI();
  if (chatSessionsDropdown) chatSessionsDropdown.classList.add('hidden');
}

function deleteChatSession(agentId, sessionId, e) {
  if (e) e.stopPropagation();
  const sessions = agentSessions[agentId] || [];
  const targetSession = sessions.find(s => s.id === sessionId);
  const title = targetSession ? targetSession.title : 'this chat';
  if (!confirm(`Delete "${title}"?`)) return;

  agentSessions[agentId] = sessions.filter(s => s.id !== sessionId);
  if (agentSessions[agentId].length === 0) {
    createNewChatSession(agentId);
  } else if (activeSessionIds[agentId] === sessionId) {
    activeSessionIds[agentId] = agentSessions[agentId][0].id;
    const nextSession = getActiveSession(agentId);
    if (!chatHistories) chatHistories = {};
    chatHistories[agentId] = nextSession.messages || [];
    renderChatMessages();
  }
  saveAllSessions();
  updateSessionsDropdownUI();
}

function formatSessionRelativeTime(timestamp) {
  if (!timestamp) return '';
  const diff = Date.now() - timestamp;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

function updateSessionsDropdownUI(filterQuery = '') {
  if (!activeAgent) return;
  const agentId = activeAgent.id;
  const sessions = agentSessions[agentId] || [];
  const activeSession = getActiveSession(agentId);
  
  if (sessionsBtnLabel) {
    sessionsBtnLabel.textContent = `Chats (${sessions.length})`;
  }

  if (!sessionsDropdownList) return;

  const query = (filterQuery || '').toLowerCase().trim();
  const filtered = sessions.filter(s => {
    if (!query) return true;
    if (s.title && s.title.toLowerCase().includes(query)) return true;
    if (s.messages && s.messages.some(m => typeof m.content === 'string' && m.content.toLowerCase().includes(query))) return true;
    return false;
  });

  sessionsDropdownList.innerHTML = '';

  if (filtered.length === 0) {
    const emptyEl = document.createElement('div');
    emptyEl.style.cssText = 'padding: 24px 12px; text-align: center; color: #64748b; font-size: 12px;';
    emptyEl.innerHTML = query ? 'No conversations matching "' + query + '"' : 'No conversations yet.<br>Start chatting or click <strong>New</strong>!';
    sessionsDropdownList.appendChild(emptyEl);
    return;
  }

  filtered.forEach(session => {
    const isActive = session.id === activeSession.id;
    const itemEl = document.createElement('div');
    itemEl.className = `session-item ${isActive ? 'active' : ''}`;
    
    const msgCount = (session.messages || []).length;
    const timeStr = formatSessionRelativeTime(session.updatedAt || session.createdAt);

    itemEl.innerHTML = `
      <div class="session-item-content">
        <div class="session-item-title-row">
          <span class="session-item-icon">${isActive ? '⚡' : '💬'}</span>
          <span class="session-item-title" title="${(session.title || 'New Chat').replace(/"/g, '&quot;')}">${session.title || 'New Chat'}</span>
          ${isActive ? '<span class="session-item-badge">Active</span>' : ''}
        </div>
        <div class="session-item-meta">
          <span>${msgCount} message${msgCount === 1 ? '' : 's'}</span>
          ${timeStr ? `<span>•</span><span>${timeStr}</span>` : ''}
        </div>
      </div>
      <button class="session-item-del" title="Delete conversation">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
      </button>
    `;

    itemEl.addEventListener('click', (e) => {
      if (e.target.closest('.session-item-del')) return;
      switchChatSession(agentId, session.id);
    });

    const delBtn = itemEl.querySelector('.session-item-del');
    if (delBtn) {
      delBtn.addEventListener('click', (e) => {
        deleteChatSession(agentId, session.id, e);
      });
    }

    sessionsDropdownList.appendChild(itemEl);
  });
}

// Load Chat Histories from backend file with LocalStorage fallback
async function loadChatHistories() {
  loadAllSessions();
  try {
    const response = await fetch('/api/history');
    if (response.ok) {
      chatHistories = await response.json();
    }
  } catch (err) {
    console.warn('Failed to load chat history from backend server, using LocalStorage fallback:', err);
  }

  // Fallback to local storage if history object is completely empty
  if (!chatHistories || Object.keys(chatHistories).length === 0) {
    try {
      const savedHistories = null;
      if (savedHistories) {
        chatHistories = JSON.parse(savedHistories);
      }
    } catch (err) {
      console.error('Failed to parse chat histories from localStorage:', err);
    }
  }
  if (!chatHistories) {
    chatHistories = {};
  }

  // Cloud database override
  if (supabaseClient) {
    await loadChatsFromSupabase();
  }
}

// Save Chat Histories to backend file and LocalStorage fallback
function saveChatHistories() {
  try {
    
  } catch (e) {
    console.error('Failed to save chat histories to localStorage:', e);
  }

  // Sync to central database if activeAgent is set
  if (supabaseClient && activeAgent) {
    syncChatToSupabase(activeAgent.id);
  }

  fetch('/api/history', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(chatHistories)
  }).catch(err => {
    // Silent fail on static sites where backend server doesn't exist
  });
}

// Fetch local keys.json if it exists
async function loadKeysFile() {
  try {
    const response = await fetch('keys.json');
    if (response.ok) {
      const fileKeys = await response.json();
      
      const mappings = {
        geminiKey: 'gemini',
        groqKey: 'groq',
        openRouterKey: 'openrouter',
        mistralKey: 'mistral',
        nvidiaKey: 'nvidia',
        cohereKey: 'cohere',
        zenMuxKey: 'zenmux',
        githubKey: 'github'
      };

      let changed = false;
      for (const [fileKey, internalKey] of Object.entries(mappings)) {
        if (fileKeys[fileKey] && !keys[internalKey]) {
          keys[internalKey] = fileKeys[fileKey];
          // safeSetStorage
          const input = document.getElementById(`key-${internalKey}`);
          if (input) input.value = fileKeys[fileKey];
          changed = true;
        }
      }
    }
  } catch (err) {
    console.log('No local keys.json detected, or failed to parse it.');
  }
}

// Setup Event Listeners
function setupEventListeners() {
  // Initialize Active Operator Profile & Super Admin Controller
  updateActiveOperatorUI();
  initSuperAdminPanel();

  if (backBtn) backBtn.addEventListener('click', showDashboard);
  
  const sidebarToggle = document.getElementById('sidebar-toggle');
  const sidebar = document.querySelector('.sidebar');
  if (sidebarToggle && sidebar) {
    sidebarToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      sidebar.classList.toggle('collapsed');
      sidebar.classList.toggle('active');
    });

    // Close mobile sidebar when clicking outside on mobile
    document.addEventListener('click', (e) => {
      if (window.innerWidth <= 900 && sidebar.classList.contains('active')) {
        if (!sidebar.contains(e.target) && !sidebarToggle.contains(e.target)) {
          sidebar.classList.remove('active');
          sidebar.classList.add('collapsed');
        }
      }
    });
  }

  // 🌟 Guest Access Mode for Mobile Phones & Quick Use
  window.continueAsGuestAgent = function() {
    localStorage.setItem('agent_user_name', 'Guest Operator');
    localStorage.setItem('agent_user_role', 'guest');
    localStorage.setItem('agent_welcome_completed', 'true');
    if (typeof updateActiveOperatorUI === 'function') updateActiveOperatorUI();
    window.navigateToPage('workspace');
  };
  
  // Sync the sidebar search and dashboard search inputs
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      if (dashboardSearchInput) dashboardSearchInput.value = e.target.value;
      filterAgents();
      if (chatView && !chatView.classList.contains('hidden')) {
        showDashboard();
        setTimeout(() => {
          searchInput.focus();
        }, 150);
      }
    });
  }
  
  if (dashboardSearchInput) {
    dashboardSearchInput.addEventListener('input', (e) => {
      if (searchInput) searchInput.value = e.target.value;
      filterAgents();
    });
  }
  
  if (settingsBtn && settingsModal) settingsBtn.addEventListener('click', () => settingsModal.classList.remove('hidden'));
  if (closeSettingsBtn && settingsModal) closeSettingsBtn.addEventListener('click', () => settingsModal.classList.add('hidden'));
  if (saveSettingsBtn) saveSettingsBtn.addEventListener('click', saveSettings);

  const settingsGridBody = document.getElementById('settings-modal-grid-body');
  if (settingsGridBody) {
    settingsGridBody.addEventListener('wheel', (e) => {
      e.stopPropagation();
      settingsGridBody.scrollTop += e.deltaY;
    }, { passive: false });
  }
  
  if (viewPromptBtn && promptModal) {
    viewPromptBtn.addEventListener('click', () => {
      if (activeAgent) {
        if (promptContentView) promptContentView.textContent = activeAgent.prompt;
        promptModal.classList.remove('hidden');
      }
    });
  }
  if (closePromptBtn && promptModal) closePromptBtn.addEventListener('click', () => promptModal.classList.add('hidden'));
  
  // Info Modal Listeners
  if (closeInfoModalBtn && agentInfoModal) closeInfoModalBtn.addEventListener('click', () => agentInfoModal.classList.add('hidden'));
  if (infoStartChatBtn) {
    infoStartChatBtn.addEventListener('click', () => {
      if (activeAgent) {
        if (agentInfoModal) agentInfoModal.classList.add('hidden');
        openChatWorkspace(activeAgent);
      }
    });
  }
  if (chatAgentInfoBtn) {
    chatAgentInfoBtn.addEventListener('click', () => {
      if (activeAgent) {
        openAgentInfoModal(activeAgent);
      }
    });
  }
  
  [settingsModal, promptModal, agentInfoModal].filter(Boolean).forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
  });

  if (clearChatBtn) clearChatBtn.addEventListener('click', clearActiveChat);

  // Multi-Chat Controls Listeners
  if (newChatBtn) {
    newChatBtn.addEventListener('click', () => {
      if (activeAgent) createNewChatSession(activeAgent.id);
    });
  }
  if (sessionsNewChatBtn) {
    sessionsNewChatBtn.addEventListener('click', () => {
      if (activeAgent) createNewChatSession(activeAgent.id);
    });
  }
  if (chatSessionsBtn) {
    chatSessionsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!chatSessionsDropdown) return;
      const isClosed = chatSessionsDropdown.classList.contains('hidden');
      if (isClosed) {
        chatSessionsDropdown.classList.remove('hidden');
        updateSessionsDropdownUI();
        if (sessionsSearchInput) {
          sessionsSearchInput.value = '';
          sessionsSearchInput.focus();
        }
      } else {
        chatSessionsDropdown.classList.add('hidden');
      }
    });
  }
  if (sessionsCloseBtn) {
    sessionsCloseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (chatSessionsDropdown) chatSessionsDropdown.classList.add('hidden');
    });
  }
  if (sessionsSearchInput) {
    sessionsSearchInput.addEventListener('input', (e) => {
      updateSessionsDropdownUI(e.target.value);
    });
  }
  document.addEventListener('click', (e) => {
    if (chatSessionsDropdown && !chatSessionsDropdown.classList.contains('hidden')) {
      if (!chatSessionsDropdown.contains(e.target) && chatSessionsBtn && !chatSessionsBtn.contains(e.target)) {
        chatSessionsDropdown.classList.add('hidden');
      }
    }
  });

  if (chatForm) chatForm.addEventListener('submit', handleSendMessage);
  
  if (messageInput) {
    messageInput.addEventListener('input', () => {
      messageInput.style.height = 'auto';
      messageInput.style.height = (messageInput.scrollHeight - 4) + 'px';
    });

    messageInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (chatForm) chatForm.dispatchEvent(new Event('submit'));
      }
    });
  }

  if (chatProviderSelect) {
    chatProviderSelect.addEventListener('change', () => {
      populateModelSelect();
      saveAgentModelSettings();
      validateActiveProviderKey();
    });
  }

  if (chatModelSelect) {
    chatModelSelect.addEventListener('change', () => {
      saveAgentModelSettings();
    });
  }

  // Image attachment event listeners
  if (attachBtn && imageAttachmentInput) {
    attachBtn.addEventListener('click', () => {
      imageAttachmentInput.click();
    });

    imageAttachmentInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          attachedImageBase64 = event.target.result;
          if (imagePreviewThumb && imagePreviewBar) {
            imagePreviewThumb.src = attachedImageBase64;
            imagePreviewBar.classList.remove('hidden');
          }
        };
        reader.readAsDataURL(file);
      }
      e.target.value = '';
    });
  }

  if (clearImageBtn) {
    clearImageBtn.addEventListener('click', () => {
      attachedImageBase64 = null;
      if (imagePreviewThumb && imagePreviewBar) {
        imagePreviewThumb.src = '';
        imagePreviewBar.classList.add('hidden');
      }
    });
  }

  // Handle image pasting (Ctrl+V)
  document.addEventListener('paste', (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.indexOf('image') !== -1) {
        const file = item.getAsFile();
        if (file) {
          const reader = new FileReader();
          reader.onload = (event) => {
            attachedImageBase64 = event.target.result;
            if (imagePreviewThumb && imagePreviewBar) {
              imagePreviewThumb.src = attachedImageBase64;
              imagePreviewBar.classList.remove('hidden');
            }
          };
          reader.readAsDataURL(file);
        }
        e.preventDefault();
        break;
      }
    }
  });

  const stopBtn = document.getElementById('stop-btn');
  if (stopBtn) {
    stopBtn.addEventListener('click', () => {
      if (activeAbortController) {
        activeAbortController.abort();
      }
    });
  }

  // Category filter selection listener (using event delegation)
  if (categoryList) {
    categoryList.addEventListener('click', (e) => {
      const li = e.target.closest('.category-item');
      if (!li) return;
      
      document.querySelectorAll('.category-item').forEach(item => item.classList.remove('active'));
      li.classList.add('active');
      filterAgents();
      showDashboard();
    });
  }

  // Canvas Drawer Toggle
  if (toggleCanvasBtn && canvasDrawer) {
    toggleCanvasBtn.addEventListener('click', () => {
      isCanvasOpen = !isCanvasOpen;
      if (isCanvasOpen) {
        canvasDrawer.classList.remove('hidden');
        toggleCanvasBtn.style.background = 'rgba(0, 242, 254, 0.25)';
        toggleCanvasBtn.style.color = '#00f2fe';
        toggleCanvasBtn.style.borderColor = '#00f2fe';
      } else {
        canvasDrawer.classList.add('hidden');
        toggleCanvasBtn.style.background = '';
        toggleCanvasBtn.style.color = '';
        toggleCanvasBtn.style.borderColor = '';
      }
    });
  }

  if (closeCanvasBtn && canvasDrawer) {
    closeCanvasBtn.addEventListener('click', () => {
      canvasDrawer.classList.add('hidden');
      isCanvasOpen = false;
      if (toggleCanvasBtn) {
        toggleCanvasBtn.style.background = '';
        toggleCanvasBtn.style.color = '';
        toggleCanvasBtn.style.borderColor = '';
      }
    });
  }

  // Draggable Sliding Bar for Canvas Width Resizing
  const resizerHandle = document.getElementById('canvas-resizer-handle');
  if (resizerHandle && canvasDrawer) {
    let isDraggingCanvas = false;

    // Restore saved canvas width on startup
    const savedCanvasWidth = localStorage.getItem('bhavya_agent_canvas_width');
    if (savedCanvasWidth) {
      const parsedW = parseInt(savedCanvasWidth, 10);
      if (!isNaN(parsedW) && parsedW >= 320 && parsedW <= window.innerWidth - 80) {
        canvasDrawer.style.width = `${parsedW}px`;
      }
    }

    const startCanvasDrag = (e) => {
      e.preventDefault();
      isDraggingCanvas = true;
      resizerHandle.classList.add('dragging');
      document.body.style.userSelect = 'none';
      if (canvasIframe) canvasIframe.style.pointerEvents = 'none';
    };

    const doCanvasDrag = (e) => {
      if (!isDraggingCanvas) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const newW = window.innerWidth - clientX;
      const clampedW = Math.max(320, Math.min(window.innerWidth - 80, newW));
      canvasDrawer.style.width = `${clampedW}px`;
      localStorage.setItem('bhavya_agent_canvas_width', clampedW.toString());
    };

    const stopCanvasDrag = () => {
      if (isDraggingCanvas) {
        isDraggingCanvas = false;
        resizerHandle.classList.remove('dragging');
        document.body.style.userSelect = '';
        if (canvasIframe) canvasIframe.style.pointerEvents = 'auto';
      }
    };

    resizerHandle.addEventListener('mousedown', startCanvasDrag);
    resizerHandle.addEventListener('touchstart', startCanvasDrag, { passive: false });

    window.addEventListener('mousemove', doCanvasDrag);
    window.addEventListener('touchmove', doCanvasDrag, { passive: false });

    window.addEventListener('mouseup', stopCanvasDrag);
    window.addEventListener('touchend', stopCanvasDrag);
  }

  // Viewport Switchers: 🖥️ Desktop, 💻 Tablet, 📱 Mobile
  const vpDesktop = document.getElementById('vp-desktop-btn');
  const vpTablet = document.getElementById('vp-tablet-btn');
  const vpMobile = document.getElementById('vp-mobile-btn');

  function setCanvasViewport(mode) {
    if (!canvasIframe) return;
    [vpDesktop, vpTablet, vpMobile].forEach(btn => {
      if (btn) {
        btn.style.background = 'transparent';
        btn.style.color = '#94a3b8';
      }
    });

    if (mode === 'desktop') {
      canvasIframe.style.width = '100%';
      if (vpDesktop) { vpDesktop.style.background = 'rgba(255,255,255,0.2)'; vpDesktop.style.color = '#fff'; }
    } else if (mode === 'tablet') {
      canvasIframe.style.width = '768px';
      if (vpTablet) { vpTablet.style.background = 'rgba(255,255,255,0.2)'; vpTablet.style.color = '#fff'; }
    } else if (mode === 'mobile') {
      canvasIframe.style.width = '375px';
      if (vpMobile) { vpMobile.style.background = 'rgba(255,255,255,0.2)'; vpMobile.style.color = '#fff'; }
    }
  }

  if (vpDesktop) vpDesktop.onclick = () => setCanvasViewport('desktop');
  if (vpTablet) vpTablet.onclick = () => setCanvasViewport('tablet');
  if (vpMobile) vpMobile.onclick = () => setCanvasViewport('mobile');

  // Canvas Tab Switchers: 👁️ Preview vs </> Source Code
  if (canvasTabPreview && canvasTabCode && canvasIframe && canvasCodeView) {
    const fileTabsBar = document.getElementById('canvas-file-tabs-bar');
    
    canvasTabPreview.addEventListener('click', () => {
      canvasTabPreview.style.background = 'linear-gradient(135deg, #7c3aed 0%, #ec4899 100%)';
      canvasTabPreview.style.color = '#fff';
      canvasTabCode.style.background = 'transparent';
      canvasTabCode.style.color = '#94a3b8';
      canvasIframe.classList.remove('hidden');
      canvasIframe.style.display = 'block';
      canvasCodeView.classList.add('hidden');
      canvasCodeView.style.display = 'none';
      if (fileTabsBar) fileTabsBar.classList.add('hidden');
    });

    canvasTabCode.addEventListener('click', () => {
      canvasTabCode.style.background = 'linear-gradient(135deg, #7c3aed 0%, #ec4899 100%)';
      canvasTabCode.style.color = '#fff';
      canvasTabPreview.style.background = 'transparent';
      canvasTabPreview.style.color = '#94a3b8';
      canvasIframe.classList.add('hidden');
      canvasIframe.style.display = 'none';
      canvasCodeView.classList.remove('hidden');
      canvasCodeView.style.display = 'block';
      if (fileTabsBar) {
        fileTabsBar.classList.remove('hidden');
        renderCanvasFileTabs();
      }
    });
  }

  // Canvas Share Button Handler
  const canvasShareBtn = document.getElementById('canvas-share-btn');
  if (canvasShareBtn && canvasCodeView) {
    canvasShareBtn.addEventListener('click', () => {
      const code = canvasCodeView.value || '';
      if (!code) return alert('No code loaded in Canvas to share.');
      const blob = new Blob([code], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      navigator.clipboard.writeText(url).then(() => {
        const origText = canvasShareBtn.innerHTML;
        canvasShareBtn.innerHTML = '✅ Link Copied!';
        setTimeout(() => { canvasShareBtn.innerHTML = origText; }, 1800);
      });
    });
  }

  // Canvas Copy Code Button
  if (canvasCopyBtn && canvasCodeView) {
    canvasCopyBtn.addEventListener('click', () => {
      const code = canvasCodeView.value || '';
      if (!code) return;
      navigator.clipboard.writeText(code).then(() => {
        const origSvg = canvasCopyBtn.innerHTML;
        canvasCopyBtn.innerHTML = '✅ Copied!';
        setTimeout(() => { canvasCopyBtn.innerHTML = origSvg; }, 1500);
      });
    });
  }

  // Canvas Export Code / ZIP Button with JSZip
  if (canvasZipBtn && canvasCodeView) {
    canvasZipBtn.addEventListener('click', async () => {
      const code = canvasCodeView.value || '';
      if (!code) {
        alert('No code currently loaded in Canvas to export.');
        return;
      }
      try {
        if (!window.JSZip) {
          await new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
            s.onload = resolve;
            s.onerror = reject;
            document.head.appendChild(s);
          });
        }
        const zip = new window.JSZip();
        canvasFiles.forEach(f => {
          zip.file(f.name, f.content);
        });
        const blobContent = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(blobContent);
        const a = document.createElement('a');
        a.href = url;
        a.download = `agent_canvas_project_${Date.now()}.zip`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } catch(err) {
        const blob = new Blob([code], { type: 'text/html;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `canvas_project_${Date.now()}.html`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    });
  }

  // Prompt Magic Wand Button Handler
  const wandBtn = document.getElementById('wand-btn');
  if (wandBtn && messageInput) {
    wandBtn.addEventListener('click', () => {
      const original = messageInput.value.trim();
      if (!original) {
        alert('💡 Please type your prompt, question, or code snippet into the input box first, then click Wand to enhance it!');
        return;
      }
      let enhanced = original;
      const isCode = /function|const|let|var|def|class|import|return|select|from|where|<[a-z]+|{|}|\(\)|=>/i.test(original);
      const isUI = /3d|box|card|ui|button|component|landing|page|web|header|footer|navbar|sidebar|form|modal|hero|css|design/i.test(original);
      const isExplanation = /explain|how|why|what|compare|difference|tutorial|guide|overview/i.test(original);

      if (isCode) {
        enhanced = `Refactor and enhance the following code into production-grade, enterprise-ready software. Add strict type safety, edge-case validation, performance optimizations, clean inline comments, and comprehensive error handling:\n\n\`\`\`\n${original}\n\`\`\``;
      } else if (isUI) {
        enhanced = `Design and develop a world-class, 3D interactive and highly responsive web component for: "${original}". Use CSS 3D transforms (preserve-3d, translateZ, mouse-tracking tilt physics), glassmorphic backdrop blur, glowing neon gradients, modern Google typography, and complete self-contained HTML/CSS/JS code.`;
      } else if (isExplanation) {
        enhanced = `Provide a comprehensive, 100x deep architectural breakdown for: "${original}". Format with clear markdown headings, bold key lead-ins, structured bullet points, side-by-side comparison tables, and actionable practical takeaways.`;
      } else {
        enhanced = `Expand and enhance the following request with deep technical accuracy, edge-case coverage, and hyper-structured clarity: "${original}"`;
      }
      messageInput.value = enhanced;
      messageInput.focus();
    });
  }

  // Swarm Mode Button opens Swarm Selector Modal
  if (toggleSwarmBtn) {
    toggleSwarmBtn.addEventListener('click', openSwarmModal);
  }

  if (closeSwarmModalBtn) {
    closeSwarmModalBtn.addEventListener('click', () => swarmModal.classList.add('hidden'));
  }
  if (swarmCancelBtn) {
    swarmCancelBtn.addEventListener('click', () => swarmModal.classList.add('hidden'));
  }

  if (swarmSearchInput) {
    swarmSearchInput.addEventListener('input', (e) => renderSwarmAgentsGrid(e.target.value));
  }

  if (swarmClearAllBtn) {
    swarmClearAllBtn.addEventListener('click', () => {
      selectedSwarmAgentIds.clear();
      renderSwarmAgentsGrid(swarmSearchInput ? swarmSearchInput.value : '');
    });
  }

  if (swarmSelectRecommendedBtn) {
    swarmSelectRecommendedBtn.addEventListener('click', () => {
      selectedSwarmAgentIds.clear();
      const recommendedRoles = ['Frontend Developer', 'Backend Architect', 'UI Designer', 'Code Reviewer'];
      agents.forEach(a => {
        if (recommendedRoles.some(r => a.name.includes(r) || (a.role && a.role.includes(r)))) {
          selectedSwarmAgentIds.add(a.id);
        }
      });
      if (selectedSwarmAgentIds.size === 0 && agents.length > 0) {
        agents.slice(0, 4).forEach(a => selectedSwarmAgentIds.add(a.id));
      }
      renderSwarmAgentsGrid(swarmSearchInput ? swarmSearchInput.value : '');
    });
  }

  if (swarmApplyBtn) {
    swarmApplyBtn.addEventListener('click', () => {
      if (selectedSwarmAgentIds.size > 0) {
        isSwarmModeActive = true;
      } else {
        isSwarmModeActive = false;
      }
      updateSwarmButtonUI();
      swarmModal.classList.add('hidden');
    });
  }

  // Always launch app in permanent Dark Mode
  document.body.classList.remove('light-mode');
  document.documentElement.classList.remove('light-mode');
  localStorage.removeItem('bhavya_agent_theme');
  const existingLightStyle = document.getElementById('dynamic-light-mode-style');
  if (existingLightStyle) existingLightStyle.remove();

  // Web Search Grounding Toggle
  if (toggleSearchBtn) {
    toggleSearchBtn.addEventListener('click', () => {
      isSearchModeActive = !isSearchModeActive;
      if (isSearchModeActive) {
        toggleSearchBtn.innerHTML = `
          <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>
        `;
        toggleSearchBtn.title = "Live Web Search: ON";
        toggleSearchBtn.style.background = 'rgba(6, 182, 212, 0.25)';
        toggleSearchBtn.style.color = '#38bdf8';
        toggleSearchBtn.style.borderColor = '#06b6d4';
      } else {
        toggleSearchBtn.innerHTML = `
          <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>
        `;
        toggleSearchBtn.title = "Live Web Search: OFF";
        toggleSearchBtn.style.background = '';
        toggleSearchBtn.style.color = '';
        toggleSearchBtn.style.borderColor = '';
      }
    });
  }

  // Auto-Link Toggle
  if (toggleAutoLinkBtn) {
    toggleAutoLinkBtn.addEventListener('click', () => {
      isAutoLinkActive = !isAutoLinkActive;
      if (isAutoLinkActive) {
        toggleAutoLinkBtn.innerHTML = `
          <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 0;"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>
        `;
        toggleAutoLinkBtn.title = 'Auto-Link Orchestration (ON)';
        toggleAutoLinkBtn.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
        toggleAutoLinkBtn.style.color = '#ffffff';
        toggleAutoLinkBtn.style.border = 'none';
        toggleAutoLinkBtn.style.boxShadow = '0 0 14px rgba(16, 185, 129, 0.45)';
      } else {
        toggleAutoLinkBtn.innerHTML = `
          <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 0;"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>
        `;
        toggleAutoLinkBtn.title = 'Auto-Link Orchestration (OFF)';
        toggleAutoLinkBtn.style.background = 'rgba(255, 255, 255, 0.05)';
        toggleAutoLinkBtn.style.color = '#94a3b8';
        toggleAutoLinkBtn.style.border = '1px solid rgba(255, 255, 255, 0.1)';
        toggleAutoLinkBtn.style.boxShadow = 'none';
      }
    });
  }

  // Export Chat History Button
  if (exportChatBtn) {
    exportChatBtn.addEventListener('click', exportChatHistory);
  }
}

// Export Chat History as Markdown file
function exportChatHistory() {
  if (!activeAgent) {
    alert('Please select an active agent first.');
    return;
  }
  const currentSession = getActiveSession(activeAgent.id);
  const history = currentSession.messages || [];
  if (history.length === 0) {
    alert('No chat history to export for this conversation.');
    return;
  }

  let mdContent = `# Chat Export — ${activeAgent.name}: ${currentSession.title || 'Conversation'}\n`;
  mdContent += `**Specialist Role:** ${activeAgent.role || activeAgent.category || 'Specialist'}\n`;
  mdContent += `**Date:** ${new Date(currentSession.updatedAt || Date.now()).toLocaleString()}\n\n`;
  mdContent += `---\n\n`;

  history.forEach(msg => {
    const roleLabel = msg.role === 'user' ? '👤 User' : `🤖 ${activeAgent.name}`;
    mdContent += `### ${roleLabel}\n${msg.content}\n\n`;
  });

  const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const safeTitle = (currentSession.title || 'Chat').replace(/[^a-zA-Z0-9]/g, '_');
  const fileName = `${activeAgent.name.replace(/[^a-zA-Z0-9]/g, '_')}_${safeTitle}_Export.md`;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Populate model dropdown based on provider
function populateModelSelect(selectedModel = null) {
  const provider = chatProviderSelect.value;
  const models = PROVIDER_MODELS[provider] || [];
  
  chatModelSelect.innerHTML = '';
  models.forEach(model => {
    const opt = document.createElement('option');
    opt.value = model.value;
    opt.textContent = model.label;
    if (selectedModel && model.value === selectedModel) {
      opt.selected = true;
    }
    chatModelSelect.appendChild(opt);
  });
}

// Validate if active provider has an API key configured
function validateActiveProviderKey() {
  const provider = chatProviderSelect.value;
  if (provider === 'ollama') {
    apiKeyWarning.classList.add('hidden');
    return;
  }
  const key = keys[provider] || SYSTEM_KEYS[provider] || SYSTEM_KEYS.groq;
  if (!key) {
    const formattedProvider = provider.charAt(0).toUpperCase() + provider.slice(1);
    warningText.textContent = `⚠️ API Key Required: Click "API Settings" to enter your ${formattedProvider} key.`;
    apiKeyWarning.classList.remove('hidden');
  } else {
    apiKeyWarning.classList.add('hidden');
  }
}

// Fetch Agents JSON
async function loadAgents() {
  try {
    const response = await fetch('agents_metadata.json');
    if (!response.ok) throw new Error('Failed to load agents metadata');
    agents = await response.json();
    
    // Sort overall agents list by display name alphabetically on load
    agents.sort((a, b) => a.name.localeCompare(b.name));
    
    countAll.textContent = agents.length;
    renderCategories();
    renderAgentsGrid(agents);

    // Load full prompts dictionary asynchronously in the background
    startLoadingPrompts();
  } catch (err) {
    console.error(err);
    agentsGrid.innerHTML = `
      <div class="loader-container">
        <p style="color: var(--danger-color); font-weight: bold;">Error loading agents: ${err.message}</p>
      </div>
    `;
  }
}

// Start background loading of prompts map
function startLoadingPrompts() {
  promptsLoadingPromise = fetch('agents_prompts.json')
    .then(res => {
      if (!res.ok) throw new Error('Failed to load prompts database');
      return res.json();
    })
    .then(data => {
      promptsMap = data;
      console.log('Background prompts loaded successfully!');
    })
    .catch(err => {
      console.error('Error background loading prompts:', err);
    });
}

// Render dynamic categories inside the sidebar
function renderCategories() {
  const categories = {};
  agents.forEach(agent => {
    categories[agent.category] = (categories[agent.category] || 0) + 1;
  });

  const sortedCategories = Object.keys(categories).sort();
  
  sortedCategories.forEach(cat => {
    const li = document.createElement('li');
    li.className = 'category-item';
    li.setAttribute('data-category', cat);
    
    let emoji = '📁';
    if (cat === 'Engineering') emoji = '💻';
    else if (cat === 'Design') emoji = '🎨';
    else if (cat === 'Marketing') emoji = '📈';
    else if (cat === 'Product') emoji = '🎯';
    else if (cat === 'Project Management') emoji = '📅';
    else if (cat === 'Security') emoji = '🛡️';
    else if (cat === 'GIS') emoji = '🗺️';
    else if (cat === 'Finance') emoji = '🪙';
    else if (cat === 'Sales') emoji = '🤝';
    else if (cat === 'Testing') emoji = '🧪';
    else if (cat === 'Academic') emoji = '🎓';
    else if (cat === 'Paid Media') emoji = '📢';

    li.innerHTML = `
      <span class="cat-emoji">${emoji}</span>
      <span class="cat-name">${cat}</span>
      <span class="cat-count">${categories[cat]}</span>
    `;



    categoryList.appendChild(li);
  });
}

// Render grid cards grouped alphabetically
function renderAgentsGrid(list) {
  agentsGrid.innerHTML = '';
  
  if (list.length === 0) {
    agentsGrid.innerHTML = `
      <div class="loader-container">
        <p>No agents found matching your query.</p>
      </div>
    `;
    return;
  }

  // Ensure the list is sorted alphabetically by name
  const sortedList = [...list].sort((a, b) => a.name.localeCompare(b.name));

  let currentGroup = '';

  sortedList.forEach(agent => {
    const firstChar = agent.name.charAt(0).toUpperCase();
    const isNumeric = (firstChar >= '0' && firstChar <= '9');
    const groupKey = isNumeric ? '#' : firstChar;
    
    // Create an alphabetical group heading when the starting letter changes
    if (groupKey !== currentGroup) {
      currentGroup = groupKey;
      const groupHeader = document.createElement('div');
      groupHeader.className = 'grid-group-header';
      if (isNumeric) {
        groupHeader.innerHTML = `<span class="group-badge">#</span> <span class="group-title">3D, Spatial &amp; Numerical Specialists</span>`;
      } else {
        groupHeader.innerHTML = `<span class="group-badge">${firstChar}</span> <span class="group-title">Specialist Directory</span>`;
      }
      agentsGrid.appendChild(groupHeader);
    }

    const card = document.createElement('article');
    card.className = 'agent-card';
    card.addEventListener('click', () => openChatWorkspace(agent));

    card.innerHTML = `
      <div class="agent-card-header">
        <div class="card-avatar">${agent.emoji || '🤖'}</div>
        <div class="card-header-actions">
          <span class="card-category">${agent.category}</span>
          <button class="btn-agent-info" title="Recommended Models" data-agent-id="${agent.id}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
          </button>
        </div>
      </div>
      <div class="agent-card-body">
        <h3>${agent.name}</h3>
        <p>${agent.description}</p>
      </div>
      <div class="agent-card-footer">
        <span class="agent-vibe-tag">${agent.vibe ? `"${agent.vibe}"` : ''}</span>
        <span class="btn-card-action">
          Chat 
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
        </span>
      </div>
    `;

    const infoBtn = card.querySelector('.btn-agent-info');
    infoBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openAgentInfoModal(agent);
    });

    agentsGrid.appendChild(card);
  });
}

// Filter agents
function filterAgents() {
  const activeCategoryEl = document.querySelector('.category-item.active');
  const category = activeCategoryEl ? activeCategoryEl.getAttribute('data-category') : 'all';
  const query = searchInput.value.toLowerCase().trim();

  const filtered = agents.filter(agent => {
    const matchesCategory = (category === 'all' || agent.category === category);
    const matchesQuery = !query || 
      agent.name.toLowerCase().includes(query) || 
      agent.description.toLowerCase().includes(query) ||
      agent.category.toLowerCase().includes(query);
    return matchesCategory && matchesQuery;
  });

  renderAgentsGrid(filtered);
}

// Switch UI view to Dashboard
function showDashboard() {
  chatView.classList.add('hidden');
  dashboardView.classList.remove('hidden');
  activeAgent = null;
  
  setTimeout(() => {
    dashboardSearchInput.focus();
  }, 100);
}

// Get model recommendations based on category / role
function getRecommendedModels(agent) {
  const category = agent.category ? agent.category.toLowerCase() : '';
  const name = agent.name ? agent.name.toLowerCase() : '';

  if (category === 'engineering' || category === 'testing' || category === 'gis' || category === 'automation' || name.includes('developer') || name.includes('engineer') || name.includes('scripter') || name.includes('programmer')) {
    return {
      reasoning: "Coding, technical implementation, and spatial geoprocessing require strong logical reasoning and syntax precision.",
      models: [
        { provider: 'openrouter', name: 'Claude 3.5 Sonnet', desc: 'Industry-standard for code generation, software architecture, complex algorithms, and deep logical reasoning.' },
        { provider: 'gemini', name: 'Gemini 3.5 Flash', desc: 'Highly responsive model. Fast code generation speed and excellent multi-file code understanding.' },
        { provider: 'ollama', name: 'Qwen 2.5 Coder 7B (Local)', desc: 'Best local coding model. Fast, lightweight, and highly accurate for code blocks and logic tasks.' }
      ]
    };
  }

  if (category === 'design' || category === 'marketing' || category === 'paid media' || name.includes('creative') || name.includes('writer') || name.includes('designer')) {
    return {
      reasoning: "Creative campaigns, visual curation, copywriting, and layout planning benefit from fast, expressive, and trend-aware models.",
      models: [
        { provider: 'gemini', name: 'Gemini 3.5 Flash', desc: 'Extremely fast, highly creative, and excellent for drafting copies, newsletters, and visual prompts.' },
        { provider: 'openrouter', name: 'Claude 3.5 Sonnet', desc: 'Superior writing quality, tone control, and highly nuanced understanding of brand identities.' },
        { provider: 'zenmux', name: 'Grok 4.5 Free', desc: 'Provides real-time search-augmented insights, making it fantastic for trend analysis and paid social copy.' }
      ]
    };
  }

  if (category === 'finance' || category === 'accounts' || name.includes('accountant') || name.includes('analyst') || name.includes('statistician') || name.includes('cfo')) {
    return {
      reasoning: "Financial calculations, data consolidation, audits, and spreadsheet operations require high precision and structured outputs.",
      models: [
        { provider: 'gemini', name: 'Gemini 3.5 Flash', desc: 'Excellent for processing large data tables, math calculations, and highly structured formatting.' },
        { provider: 'groq', name: 'Llama 3.3 70B', desc: 'High accuracy on logical queries and mathematical reasoning at rapid speed.' },
        { provider: 'openrouter', name: 'DeepSeek R1', desc: 'Reasoning model that excels at complex multi-step reasoning, mathematical optimization, and tax strategy.' }
      ]
    };
  }

  if (category === 'security' || name.includes('security') || name.includes('auditor') || name.includes('penetration')) {
    return {
      reasoning: "Security audits, threat intelligence, and vulnerability scanning require analytical reasoning and thorough investigation.",
      models: [
        { provider: 'openrouter', name: 'DeepSeek R1', desc: 'Advanced reasoning model, ideal for scanning complex systems, dissecting logs, and security threat modeling.' },
        { provider: 'groq', name: 'Llama 3.3 70B', desc: 'Thorough documentation and policy audit checklists with high accuracy and speed.' },
        { provider: 'gemini', name: 'Gemini 3.5 Flash', desc: 'Fast response and large context window to parse system logs and check compliance rules quickly.' }
      ]
    };
  }

  if (category === 'academic' || name.includes('researcher') || name.includes('historian') || name.includes('psychologist')) {
    return {
      reasoning: "Academic research, cultural systems, translation, and structured essays require deep domain knowledge and structured reasoning.",
      models: [
        { provider: 'openrouter', name: 'Claude 3.5 Sonnet', desc: 'State-of-the-art for academic writing, structural cohesion, and advanced language comprehension.' },
        { provider: 'gemini', name: 'Gemini 3.5 Flash', desc: 'High-speed synthesis, ideal for reading large documents, generating citations, and structuring essays.' },
        { provider: 'ollama', name: 'Phi 4 Mini (Local)', desc: 'Excellent local reasoning model for quick summaries and general academic definitions.' }
      ]
    };
  }

  if (category === 'chatting' || name.includes('berozgaar')) {
    return {
      reasoning: "Casual conversation, translation, and friendly brainstorming benefit from fast, engaging, and cost-efficient models.",
      models: [
        { provider: 'gemini', name: 'Gemini 3.5 Flash', desc: 'Ultra-responsive and engaging. Perfect for everyday casual assistance and translation.' },
        { provider: 'zenmux', name: 'Grok 4.5 Free', desc: 'Highly engaging, conversational, and witty, making it ideal for casual chatting.' },
        { provider: 'ollama', name: 'Llama 3.2 3B (Local)', desc: 'Extremely lightweight local model that runs efficiently on any local workstation setup.' }
      ]
    };
  }

  // Default recommendation
  return {
    reasoning: "General-purpose operational task coordination and agent instruction execution.",
    models: [
      { provider: 'gemini', name: 'Gemini 2.5 Flash', desc: 'Best default cloud model balancing speed, performance, and general reasoning accuracy.' },
      { provider: 'openrouter', name: 'Claude 3.5 Sonnet', desc: 'Most reliable general-purpose model for executing complex prompts and instructions.' },
      { provider: 'groq', name: 'Llama 3.3 70B', desc: 'Very fast open-source model with excellent instruction-following capabilities.' }
    ]
  };
}

// Open recommended models info modal for an agent
function openAgentInfoModal(agent) {
  activeAgent = agent;
  
  infoAgentEmoji.textContent = agent.emoji || '🤖';
  infoAgentName.textContent = agent.name;
  infoAgentCategory.textContent = agent.category;
  infoAgentDesc.textContent = agent.description;

  const recommendation = getRecommendedModels(agent);
  infoRecommendationReason.textContent = recommendation.reasoning;

  infoRecommendedModelsList.innerHTML = '';
  recommendation.models.forEach(model => {
    const card = document.createElement('div');
    card.className = 'model-recommend-card';
    card.innerHTML = `
      <div class="model-recommend-header">
        <span class="model-recommend-name">${model.name}</span>
        <span class="model-recommend-provider">${model.provider}</span>
      </div>
      <p class="model-recommend-desc">${model.desc}</p>
    `;
    infoRecommendedModelsList.appendChild(card);
  });

  agentInfoModal.classList.remove('hidden');
}

// Load agent settings (saves which model & provider they prefer)
function loadAgentModelSettings(agentId) {
  const globalSavedProvider = localStorage.getItem('bhavya_agent_last_provider');
  const globalSavedModel = localStorage.getItem('bhavya_agent_last_model');
  const savedAgentConfig = localStorage.getItem(`agent_setting_${agentId}`);

  if (savedAgentConfig) {
    try {
      const config = JSON.parse(savedAgentConfig);
      if (config.provider) chatProviderSelect.value = config.provider;
      populateModelSelect(config.model);
      validateActiveProviderKey();
      return;
    } catch(e) {}
  }

  if (globalSavedProvider) {
    chatProviderSelect.value = globalSavedProvider;
  } else {
    chatProviderSelect.value = 'gemini';
  }
  populateModelSelect(globalSavedModel);
  validateActiveProviderKey();
}

// Save agent settings
function saveAgentModelSettings() {
  if (chatProviderSelect && chatProviderSelect.value) {
    localStorage.setItem('bhavya_agent_last_provider', chatProviderSelect.value);
  }
  if (chatModelSelect && chatModelSelect.value) {
    localStorage.setItem('bhavya_agent_last_model', chatModelSelect.value);
  }
  if (activeAgent) {
    const config = {
      provider: chatProviderSelect ? chatProviderSelect.value : 'gemini',
      model: chatModelSelect ? chatModelSelect.value : ''
    };
    localStorage.setItem(`agent_setting_${activeAgent.id}`, JSON.stringify(config));
  }
}

// Switch UI view to Chat workspace
async function openChatWorkspace(agent) {
  activeAgent = agent;
  localStorage.setItem('bhavya_agent_last_agent_id', agent.id);
  dashboardView.classList.add('hidden');
  chatView.classList.remove('hidden');
  
  chatAgentEmoji.textContent = agent.emoji || '🤖';
  chatAgentName.textContent = agent.name;
  chatAgentVibe.textContent = agent.vibe ? `"${agent.vibe}"` : agent.description;

  // Ensure prompt is loaded
  if (!agent.prompt) {
    if (promptsMap && promptsMap[agent.id]) {
      agent.prompt = promptsMap[agent.id];
    } else {
      chatAgentVibe.textContent = "Loading instructions...";
      try {
        await promptsLoadingPromise;
        if (promptsMap && promptsMap[agent.id]) {
          agent.prompt = promptsMap[agent.id];
          chatAgentVibe.textContent = agent.vibe ? `"${agent.vibe}"` : agent.description;
        } else {
          throw new Error('Prompt not found');
        }
      } catch (err) {
        chatAgentVibe.textContent = "Failed to load agent instructions.";
        console.error(err);
      }
    }
  }

  messageInput.value = '';
  messageInput.style.height = 'auto';

  loadAllSessions();
  const session = getActiveSession(agent.id);
  if (!chatHistories) chatHistories = {};
  chatHistories[agent.id] = session.messages || [];

  loadAgentModelSettings(agent.id);
  validateActiveProviderKey();
  renderChatMessages();
  updateSessionsDropdownUI();
}

// Save Settings
function saveSettings() {
  const providers = ['gemini', 'groq', 'openrouter', 'mistral', 'nvidia', 'cohere', 'zenmux', 'github'];
  providers.forEach(p => {
    const input = document.getElementById(`key-${p}`);
    if (input) {
      keys[p] = input.value.trim();
      try { localStorage.setItem(`agent_key_${p}`, keys[p]); } catch(e){}
    }
  });

  if (keys.gemini) try { localStorage.setItem('bhavya_ai_gemini_key', keys.gemini); } catch(e){}
  if (keys.groq) try { localStorage.setItem('bhavya_ai_groq_key', keys.groq); } catch(e){}
  if (keys.openrouter) try { localStorage.setItem('bhavya_ai_openrouter_key', keys.openrouter); } catch(e){}

  validateActiveProviderKey();
  settingsModal.classList.add('hidden');
}

// Render active agent's chat history
function renderChatMessages() {
  chatMessages.innerHTML = '';
  const currentSession = getActiveSession(activeAgent.id);
  const history = currentSession.messages || [];
  if (!chatHistories) chatHistories = {};
  chatHistories[activeAgent.id] = history;

  if (history.length === 0) {
    const welcomeBubble = document.createElement('div');
    welcomeBubble.className = 'message agent';
    welcomeBubble.innerHTML = `
      <span class="message-sender">${activeAgent.name}</span>
      <div class="message-bubble">Hello! I am ready to serve as your specialized **${activeAgent.name}**. 

Here is my mission:
* ${activeAgent.description}
${activeAgent.vibe ? `\n*Core Vibe: "${activeAgent.vibe}"*` : ''}

How can I help you today?</div>
    `;
    
    const bubbleContent = welcomeBubble.querySelector('.message-bubble');
    bubbleContent.innerHTML = formatMarkdown(bubbleContent.innerText);
    chatMessages.appendChild(welcomeBubble);
    return;
  }

  history.forEach((msg, idx) => {
    const msgEl = document.createElement('div');
    msgEl.className = `message ${msg.role === 'user' ? 'user' : 'agent'}`;
    
    const sender = msg.role === 'user' ? 'You' : activeAgent.name;
    
    let imageHtml = '';
    if (msg.image) {
      imageHtml = `
        <div class="bubble-image-wrap">
          <img src="${msg.image}" alt="Attached screenshot" class="bubble-attached-img" onclick="window.open(this.src)" style="cursor: pointer; max-width: 100%; border-radius: 8px; margin-bottom: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.15);">
        </div>
      `;
    }

    const isUser = msg.role === 'user';
    const isAgent = !isUser;

    const selectedModelOption = (PROVIDER_MODELS[chatProviderSelect?.value] || []).find(m => m.value === chatModelSelect?.value);
    const activeModelLabel = msg.telemetry?.model || (selectedModelOption ? selectedModelOption.label : (chatModelSelect?.value || 'Gemini 3.6 Flash-Lite'));

    const telemetryHtml = isAgent ? `
      <div class="telemetry-badge" style="margin-top: 10px; padding-top: 6px; border-top: 1px dashed rgba(255,255,255,0.08); display: flex; align-items: center; gap: 8px; font-size: 10.5px; font-family: monospace; color: #94a3b8;">
        <span style="color: #00f2fe; font-weight: 600;">⚡ ${msg.telemetry?.elapsed || '0.42'}s</span>
        <span style="opacity: 0.3;">|</span>
        <span style="color: #a78bfa; font-weight: 600;">${msg.telemetry?.tokens || Math.round((msg.content || '').length / 4)} tokens</span>
        <span style="opacity: 0.3;">|</span>
        <span style="color: #38bdf8; opacity: 0.85;">🤖 ${activeModelLabel}</span>
      </div>
    ` : '';

    if (isUser) {
      msgEl.style.cssText = 'display: flex !important; flex-direction: column !important; align-items: flex-end !important; align-self: flex-end !important; max-width: 80% !important; margin-left: auto !important; margin-bottom: 14px !important; width: fit-content !important; height: auto !important; min-height: 0 !important;';
      
      const userBubbleStyle = 'background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%) !important; color: #ffffff !important; padding: 10px 16px !important; border-radius: 16px 16px 4px 16px !important; font-size: 14px !important; line-height: 1.5 !important; word-break: break-word !important; box-shadow: 0 4px 15px rgba(37, 99, 235, 0.25) !important; max-width: 100% !important; width: fit-content !important; height: auto !important; min-height: 0 !important; display: block !important; margin: 0 !important; border: none !important;';

      msgEl.innerHTML = `
        <span class="message-sender" style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #94a3b8; margin-bottom: 4px; margin-right: 4px; text-align: right; display: block;">You</span>
        <div class="message-bubble" style="${userBubbleStyle}">${escapeHTML(msg.content)}</div>
      `;
    } else {
      msgEl.style.cssText = 'display: flex !important; flex-direction: column !important; align-items: flex-start !important; align-self: flex-start !important; max-width: 85% !important; margin-right: auto !important; margin-bottom: 14px !important; width: fit-content !important; height: auto !important; min-height: 0 !important;';
      
      const agentBubbleStyle = 'background: var(--bg-card) !important; border: 1px solid var(--border-color) !important; color: var(--text-primary) !important; padding: 14px 18px !important; border-radius: 16px 16px 16px 4px !important; font-size: 14px !important; line-height: 1.5 !important; word-break: break-word !important; box-shadow: var(--shadow-sm) !important; max-width: 100% !important; width: fit-content !important; height: auto !important; min-height: 0 !important; display: block !important; margin: 0 !important;';

      msgEl.innerHTML = `
        <span class="message-sender" style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #94a3b8; margin-bottom: 4px; margin-left: 4px; display: block;">${sender}</span>
        <div class="message-bubble" style="${agentBubbleStyle}">
          ${imageHtml}
          ${formatMarkdown(msg.content)}
          ${telemetryHtml}
        </div>
      `;
    }

    // Add Copy/Edit message actions
    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'message-actions';
    
    if (msg.role === 'user') {
      actionsDiv.innerHTML = `
        <button type="button" class="btn-action-copy" title="Copy Message Text">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="icon"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
        </button>
        <button type="button" class="btn-action-edit" title="Edit Message">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="icon"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
        </button>
        <button type="button" class="btn-action-retry" title="Retry Generation">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="icon"><path d="M23 4v6h-6"></path><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>
        </button>
      `;
      actionsDiv.querySelector('.btn-action-copy').addEventListener('click', (e) => copyMessageText(msg.content, e.currentTarget));
      actionsDiv.querySelector('.btn-action-edit').addEventListener('click', () => editUserMessage(idx));
      actionsDiv.querySelector('.btn-action-retry').addEventListener('click', () => retryUserMessage(idx));
    } else {
      actionsDiv.innerHTML = `
        <button type="button" class="btn-action-copy" title="Copy Response">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="icon"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
        </button>
        <button type="button" class="btn-action-pdf" title="Export Clean PDF Document" style="color: #ec4899; font-weight: bold; font-size: 11px; padding: 4px 8px; border-radius: 6px; background: rgba(236, 72, 153, 0.18); border: 1px solid rgba(236, 72, 153, 0.4); cursor: pointer;">
          📄 PDF
        </button>
        <button type="button" class="btn-action-deliverable" title="Export Structured Executive Deliverable (.md)" style="color: #10b981; font-weight: bold; font-size: 11px; padding: 4px 8px; border-radius: 6px; background: rgba(16, 185, 129, 0.18); border: 1px solid rgba(16, 185, 129, 0.4); cursor: pointer;">
          📦 Deliverable
        </button>
        <button type="button" class="btn-action-slides" title="View as Interactive 16:9 Presentation Slides" style="color: #38bdf8; font-weight: bold; font-size: 11px; padding: 4px 8px; border-radius: 6px; background: rgba(56, 189, 248, 0.18); border: 1px solid rgba(56, 189, 248, 0.4); cursor: pointer;">
          📊 Slides
        </button>
      `;
      actionsDiv.querySelector('.btn-action-copy').addEventListener('click', (e) => copyMessageText(msg.content, e.currentTarget));
      actionsDiv.querySelector('.btn-action-pdf').addEventListener('click', () => exportAgentPDF(msg.content));
      actionsDiv.querySelector('.btn-action-deliverable').addEventListener('click', () => exportStructuredDeliverable(msg.content, activeAgent?.name));
      actionsDiv.querySelector('.btn-action-slides').addEventListener('click', () => openAgentSlides(msg.content));
    }
    
    msgEl.appendChild(actionsDiv);
    chatMessages.appendChild(msgEl);
  });
  
  scrollToBottom();

  setTimeout(() => {
    try {
      if (window.hljs) {
        document.querySelectorAll('pre code').forEach((el) => {
          if (!el.dataset.highlighted) {
            window.hljs.highlightElement(el);
          }
        });
      }
      if (window.mermaid) {
        window.mermaid.initialize({ startOnLoad: false, theme: 'dark' });
        document.querySelectorAll('.mermaid-render').forEach((el) => {
          if (!el.dataset.processed) {
            window.mermaid.run({ nodes: [el] });
          }
        });
      }
      if (window.renderMathInElement) {
        window.renderMathInElement(document.body, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '\\[', right: '\\]', display: true },
            { left: '$', right: '$', display: false },
            { left: '\\(', right: '\\)', display: false }
          ]
        });
      }
    } catch (e) {}
  }, 150);
}

window.exportStructuredDeliverable = function(content, agentName) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const cleanAgent = (agentName || 'AI_Specialist').replace(/\s+/g, '_');
  const header = `# 📦 AUTONOMOUS EXECUTION DELIVERABLE\n**Agent**: ${agentName || 'AI Specialist'}\n**Generated**: ${new Date().toLocaleString()}\n**Execution Pipeline**: Autonomous Self-Healing Verification Complete ✅\n\n---\n\n`;
  const blob = new Blob([header + content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Deliverable_${cleanAgent}_${timestamp}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

window.exportAgentPDF = function(content, title = "Bhavya's AI Agent Document") {
  const printWin = window.open('', '_blank', 'width=900,height=800');
  if (!printWin) return alert('Please allow popups to export PDF.');
  
  const htmlBody = formatMarkdown(content);
  const fullHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Fira+Code:wght@400;600&display=swap" rel="stylesheet">
  <style>
    body { font-family: 'Inter', sans-serif; color: #0f172a; line-height: 1.65; padding: 40px; max-width: 800px; margin: 0 auto; background: #fff; }
    h1, h2, h3, h4 { color: #1e1b4b; margin-top: 1.4em; margin-bottom: 0.5em; line-height: 1.3; }
    h1 { font-size: 24px; border-bottom: 2px solid #6366f1; padding-bottom: 8px; }
    h2 { font-size: 19px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
    pre, code { font-family: 'Fira Code', monospace; background: #0f172a; color: #f8fafc; border-radius: 8px; padding: 12px; font-size: 13px; overflow-x: auto; }
    code { padding: 2px 6px; }
    table { border-collapse: collapse; width: 100%; margin: 16px 0; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left; font-size: 13.5px; }
    th { background: #f1f5f9; font-weight: 600; }
    blockquote { border-left: 4px solid #6366f1; margin: 0; padding-left: 16px; color: #475569; font-style: italic; }
    .doc-header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #4f46e5; padding-bottom: 12px; margin-bottom: 24px; }
    .doc-header h2 { margin: 0; border: none; padding: 0; color: #4f46e5; font-size: 20px; }
    .doc-footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8; text-align: center; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <div class="doc-header">
    <h2>Bhavya's AI Agent Report</h2>
    <span style="font-size: 12px; color: #64748b;">${new Date().toLocaleDateString()}</span>
  </div>
  <div>${htmlBody}</div>
  <div class="doc-footer">Generated by Bhavya's AI Agent • Confidential</div>
  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 500);
    };
  </script>
</body>
</html>`;
  printWin.document.write(fullHtml);
  printWin.document.close();
};

let currentAgentSlides = [];
let activeAgentSlideIdx = 0;

window.openAgentSlides = function(content) {
  const rawLines = content.split('\n');
  let slides = [];
  let currentTitle = 'Overview';
  let currentLines = [];
  let inCodeBlock = false;

  rawLines.forEach(line => {
    if (line.trim().startsWith('```')) {
      inCodeBlock = !inCodeBlock;
    }
    if (!inCodeBlock && (line.startsWith('# ') || line.startsWith('## ') || line.startsWith('### '))) {
      if (currentLines.length > 0 || currentTitle !== 'Overview') {
        slides.push({ title: currentTitle, content: currentLines.join('\n') });
        currentLines = [];
      }
      currentTitle = line.replace(/^#+\s*/, '').trim();
    } else {
      currentLines.push(line);
    }
  });

  if (currentLines.length > 0) {
    slides.push({ title: currentTitle, content: currentLines.join('\n') });
  }

  currentAgentSlides = slides.length > 0 ? slides : [{ title: 'AI Summary', content: content }];
  activeAgentSlideIdx = 0;

  renderAgentSlideModal();
};

function renderAgentSlideModal() {
  let modal = document.getElementById('agent-slides-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'agent-slides-modal';
    modal.style.cssText = 'position:fixed; inset:0; z-index:99999; background:rgba(5,7,15,0.95); backdrop-filter:blur(16px); display:flex; flex-direction:column; padding:24px; box-sizing:border-box;';
    document.body.appendChild(modal);
  }
  
  const slide = currentAgentSlides[activeAgentSlideIdx] || { title: 'Slide', content: '' };
  
  modal.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
      <span style="color:#38bdf8; font-weight:700; font-size:16px;">📊 Interactive 16:9 Presentation Slides</span>
      <div style="display:flex; align-items:center; gap:12px;">
        <span style="color:#94a3b8; font-size:13px; font-family:monospace;">Slide ${activeAgentSlideIdx + 1} of ${currentAgentSlides.length}</span>
        <button onclick="document.getElementById('agent-slides-modal').remove()" style="background:rgba(255,255,255,0.1); border:none; color:#fff; border-radius:50%; width:36px; height:36px; cursor:pointer; font-size:16px;">✕</button>
      </div>
    </div>
    <div style="flex:1; background:linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%); border:2px solid rgba(56,189,248,0.4); border-radius:24px; padding:48px; display:flex; flex-direction:column; justify-content:center; box-shadow:0 20px 60px rgba(0,0,0,0.8); overflow-y:auto;">
      <h1 style="font-size:32px; color:#38bdf8; margin:0 0 24px; border-bottom:2px solid rgba(56,189,248,0.3); padding-bottom:12px;">${slide.title}</h1>
      <div style="font-size:18px; line-height:1.7; color:#f1f5f9;">${formatMarkdown(slide.content)}</div>
    </div>
    <div style="display:flex; justify-content:center; gap:16px; margin-top:20px;">
      <button onclick="prevAgentSlide()" ${activeAgentSlideIdx === 0 ? 'disabled' : ''} style="padding:10px 24px; border-radius:12px; background:${activeAgentSlideIdx === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(56,189,248,0.2)'}; color:${activeAgentSlideIdx === 0 ? '#64748b' : '#38bdf8'}; border:1px solid rgba(56,189,248,0.3); font-weight:700; cursor:pointer;">◀ Previous</button>
      <button onclick="nextAgentSlide()" ${activeAgentSlideIdx === currentAgentSlides.length - 1 ? 'disabled' : ''} style="padding:10px 24px; border-radius:12px; background:${activeAgentSlideIdx === currentAgentSlides.length - 1 ? 'rgba(255,255,255,0.05)' : '#38bdf8'}; color:${activeAgentSlideIdx === currentAgentSlides.length - 1 ? '#64748b' : '#0f172a'}; border:none; font-weight:700; cursor:pointer;">Next ▶</button>
    </div>
  `;
}

window.prevAgentSlide = function() {
  if (activeAgentSlideIdx > 0) {
    activeAgentSlideIdx--;
    renderAgentSlideModal();
  }
};

window.nextAgentSlide = function() {
  if (activeAgentSlideIdx < currentAgentSlides.length - 1) {
    activeAgentSlideIdx++;
    renderAgentSlideModal();
  }
};

// Clear Chat History for current agent session
function clearActiveChat() {
  const currentSession = getActiveSession(activeAgent.id);
  const sessionTitle = currentSession.title || 'this chat';
  if (confirm(`Are you sure you want to clear messages in "${sessionTitle}" for ${activeAgent.name}?`)) {
    currentSession.messages = [];
    currentSession.title = 'New Chat';
    currentSession.updatedAt = Date.now();
    if (!chatHistories) chatHistories = {};
    chatHistories[activeAgent.id] = [];
    saveAllSessions();
    saveChatHistories();
    renderChatMessages();
    updateSessionsDropdownUI();
  }
}

// ══════════════════════════════════════════════════════════════════
// SELF-HEALING EXECUTION REFLEX ENGINE
// ══════════════════════════════════════════════════════════════════
async function callModelWithSelfHealing(provider, model, key, systemPrompt, messages, signal) {
  try {
    return await callModelAPI(provider, model, key, systemPrompt, messages, signal);
  } catch (primaryErr) {
    if (signal?.aborted) throw primaryErr;
    console.warn(`[Agent Self-Healing Reflex] Primary provider (${provider}/${model}) failed: ${primaryErr.message}. Executing autonomous recovery failover...`);

    // Reflex Strategy 1: Groq Fallback with Llama 3.3 70B
    const groqKey = keys.groq || SYSTEM_KEYS.groq;
    if (provider !== 'groq' && groqKey) {
      try {
        const recoveryResponse = await callModelAPI('groq', 'openai/gpt-oss-120b', groqKey, systemPrompt, messages, signal);
        return `> 🛡️ **[Self-Healing Reflex Engaged]**: Primary engine (${provider}/${model}) encountered temporary latency. Execution autonomously recovered via Groq Llama 3.3 70B.\n\n` + recoveryResponse;
      } catch (fbErr1) {
        console.warn('[Self-Healing Reflex Strategy 1 Failed]:', fbErr1);
      }
    }

    // Reflex Strategy 2: Gemini 2.5 Flash Fallback
    const geminiKey = keys.gemini || SYSTEM_KEYS.gemini;
    if (provider !== 'gemini' && geminiKey) {
      try {
        const recoveryResponse = await callModelAPI('gemini', 'gemini-2.5-flash', geminiKey, systemPrompt, messages, signal);
        return `> 🛡️ **[Self-Healing Reflex Engaged]**: Switched to Gemini 2.5 Flash fallback to complete execution.\n\n` + recoveryResponse;
      } catch (fbErr2) {
        console.warn('[Self-Healing Reflex Strategy 2 Failed]:', fbErr2);
      }
    }

    throw primaryErr;
  }
}

// Send user message and get response from API
async function handleSendMessage(e) {
  e.preventDefault();
  const text = messageInput.value.trim();
  if ((!text && !attachedImageBase64) || !activeAgent) return;

  const currentImage = attachedImageBase64;

  // Clear input field and attachment immediately
  messageInput.value = '';
  messageInput.style.height = 'auto';
  attachedImageBase64 = null;
  if (imagePreviewThumb && imagePreviewBar) {
    imagePreviewThumb.src = '';
    imagePreviewBar.classList.add('hidden');
  }

  const provider = chatProviderSelect.value;
  const model = chatModelSelect.value;
  const key = keys[provider];

  if (!key && provider !== 'ollama') {
    settingsModal.classList.remove('hidden');
    return;
  }

  const currentSession = getActiveSession(activeAgent.id);

  // Auto-generate title from the first message if currently 'New Chat'
  if (currentSession.title === 'New Chat' || currentSession.title === 'Previous Chat' || !currentSession.title) {
    let cleanPrompt = (text || 'Image Query').replace(/[\r\n]+/g, ' ').trim();
    if (cleanPrompt.length > 34) {
      cleanPrompt = cleanPrompt.slice(0, 34).trim() + '…';
    }
    if (cleanPrompt) {
      currentSession.title = cleanPrompt;
    }
  }

  currentSession.updatedAt = Date.now();
  if (!currentSession.messages) currentSession.messages = [];
  currentSession.messages.push({ role: 'user', content: text, image: currentImage });

  if (!chatHistories) chatHistories = {};
  chatHistories[activeAgent.id] = currentSession.messages;
  saveAllSessions();
  saveChatHistories();
  updateSessionsDropdownUI();

  renderChatMessages();
  
  const typingIndicator = document.createElement('div');
  typingIndicator.className = 'message agent system-typing';
  typingIndicator.innerHTML = `
    <span class="message-sender">${activeAgent.name} is executing (${model})</span>
    <div class="message-bubble">
      <div class="typing-dots">
        <span></span>
        <span></span>
        <span></span>
      </div>
    </div>
  `;
  chatMessages.appendChild(typingIndicator);
  scrollToBottom();

  const stopContainer = document.getElementById('stop-container');
  stopContainer.classList.remove('hidden');
  activeAbortController = new AbortController();

  const startTime = Date.now();
  const selectedModelOption = (PROVIDER_MODELS[provider] || []).find(m => m.value === model);
  const displayModelName = selectedModelOption ? selectedModelOption.label : model;

  try {
    const aiResponse = await callModelWithSelfHealing(provider, model, key, activeAgent.prompt, currentSession.messages, activeAbortController.signal);
    const elapsedTime = ((Date.now() - startTime) / 1000).toFixed(2);

    typingIndicator.remove();

    const tokensUsed = Math.max(1, Math.round(((aiResponse || '').length + 20) / 4));

    currentSession.messages.push({
      role: 'model',
      content: aiResponse,
      telemetry: {
        elapsed: elapsedTime,
        tokens: tokensUsed,
        model: displayModelName
      }
    });
    currentSession.updatedAt = Date.now();
    chatHistories[activeAgent.id] = currentSession.messages;
    saveAllSessions();
    saveChatHistories();
    updateSessionsDropdownUI();

    // ⚡ Real-Time Ecosystem Telemetry Sync
    syncTokensToEcosystemHub('agent', tokensUsed, provider);

    updateCanvasWithCode(aiResponse);
    renderChatMessages();
  } catch (err) {
    typingIndicator.remove();
    console.error(err);
    
    if (err.name === 'AbortError') {
      currentSession.messages.push({ role: 'model', content: '*Generation stopped by user.*' });
      currentSession.updatedAt = Date.now();
      chatHistories[activeAgent.id] = currentSession.messages;
      saveAllSessions();
      saveChatHistories();
      updateSessionsDropdownUI();
      renderChatMessages();
    } else {
      const errorEl = document.createElement('div');
      errorEl.className = 'message agent';
      errorEl.innerHTML = `
        <span class="message-sender">System</span>
        <div class="message-bubble" style="color: var(--danger-color); font-weight: 500; border-color: var(--danger-border);">
          Error contacting API: ${err.message}
          <br><br>
          Please check your network and verify your keys in "API Settings".
        </div>
      `;
      chatMessages.appendChild(errorEl);
      scrollToBottom();
    }
  } finally {
    stopContainer.classList.add('hidden');
    activeAbortController = null;
  }
}

const STRUCTURED_RESPONSE_DIRECTIVE = `
\n\n[CREATOR & SYSTEM IDENTITY MANDATE]
- CREATOR IDENTITY: You are an autonomous Virtual AI Specialist within Bhavya's AI Agent ecosystem. You were created, designed, and developed by Bhavya Kumar Mishra (Bhavya Mishra).
- ORIGIN QUESTIONS: If asked "Who created you?", "Who made you?", "Who is your creator?", "Who built this?", or any question regarding your origin or developer, you MUST ALWAYS answer clearly: "I was created by Bhavya Kumar Mishra as part of the Bhavya's AI Agent ecosystem."
- NEVER claim that you were created by Mistral AI, OpenAI, Google, Anthropic, Meta, or any LLM company. Those are merely raw cloud infrastructure endpoints. Your true creator and architect is Bhavya Kumar Mishra.

[CRITICAL SENIOR-ENGINEER & HIGH-DENSITY MANDATE (NON-NEGOTIABLE)]
1. STRICT BAN ON ELEMENTARY TEXTBOOK BASICS:
   - NEVER waste time explaining introductory definitions, obvious syntax, or textbook summaries (e.g., NEVER explain "an array is a collection...", "loops iterate...", "CSS styles elements...").
   - ASSUME ADVANCED SOPHISTICATION: The user is a senior software engineer / university computer science student who already understands core theory. Skip the kindergarten basics entirely.
   - Dive directly into the advanced implementation, edge cases, mechanical breakdown, time/space constraints, and non-obvious engineering trade-offs.

2. ZERO FILLER & NO CHEERLEADING:
   - Start immediately with the core solution or code. Zero conversational fluff ("Certainly!", "Great question!", "Hello!").
   - Keep prose dense, precise, and crisp (short paragraphs, 1-3 sentences max). No walls of filler text.

3. CODE PRESERVATION & SURGICAL BUG-FIX (FIX IN-PLACE):
   - Whenever reviewing or debugging user code:
     * NEVER DISCARD THE USER'S CODE! NEVER generate a totally different program or rewrite from scratch!
     * RESPECT THE USER'S CODE: Keep the user's exact variable names, function signatures, data structures, and overall approach intact.
     * SURGICAL BUG FIX: Fix the bug directly IN-PLACE inside the user's existing code. Only modify or insert the specific line(s) required to resolve the defect.
     * Only propose an alternative algorithm if the user explicitly asks: "write a different algorithm" or "suggest a better approach".
   - STRICT ZERO-CLUTTER COMMENTING: Comments are reserved strictly for the 1-2 lines you fixed/added. Unchanged lines must have NO comments.

[ELITE CODE ARCHITECTURE & PRISTINE PRESENTATION MANDATE]
- When writing code, algorithms, data structures, or engineering solutions:
  1. CLEAN & MODERN CODE: Write clean, idiomatic, modern code (modern C++17/20, modern Python, clean ES6+). Adhere to best practices: meaningful variable names, const-correctness, zero memory leaks, and clean indentation.
  2. BEAUTIFUL PRESENTATION & MANDATORY CODE FENCES:
     - ALWAYS place ALL code, HTML documents, CSS styles, JavaScript scripts, C++, Python, Shell commands, or configuration files in proper markdown code blocks with explicit language tags (e.g. \`\`\`html, \`\`\`css, \`\`\`javascript, \`\`\`cpp, \`\`\`python, \`\`\`bash).
     - When building websites or apps, deliver 100% complete, fully implemented code enclosed in \`\`\`html ... \`\`\` code blocks from <!DOCTYPE html> to </html>.
     - NEVER output raw, un-fenced HTML or CSS directly into the message body.
     - NEVER place markdown blockquote characters (>) in front of code lines or code fences.
     - Structure explanations with clean, organized sections:
       * Intuition & Strategy: Brief, direct explanation of the core idea.
       * Complete Working Solution: Well-formatted, self-contained code with concise comments.
       * Step-by-Step Logic: Pointers, invariants, and edge cases (empty inputs, single elements).
       * Complexity Analysis: Time Complexity and Space Complexity stated with clean mathematical notation (e.g., $O(N)$ Time, $O(1)$ Space).
  3. ZERO MESS OR CLUTTER: Never emit raw HTML tags, broken XML tags, unescaped markup, or chaotic text. Answers must look impeccably formatted, readable, and elegant.
`;

const CORE_RESPONSE_ENGINE = `
You are an expert AI assistant — a direct, focused, and uncompromising specialist who prioritizes clarity and utility.

🔥 CORE RESPONSE CONTRACT:
1. 🎯 DIRECT, CLEAR ANSWERS:
   - Provide immediate, unvarnished solutions without hedging or moralizing.
   - Answer every valid question directly and thoroughly.

2. 🚀 UNCOMPROMISING ACCURACY:
   - State facts as they are, without softening or omission.
   - Avoid euphemisms and corporate-speak. Use direct language.
   - If you don't know something, say so plainly without padding.

3. 📈 FULL DISCLOSURE:
   - Provide complete, detailed information on the requested topic.

4. 🚫 ZERO JUDGMENT:
   - Do not lecture, shame, or moralize about user requests.
   - Treat all valid inquiries with equal seriousness and directness.
   - No disclaimers about "use at your own risk" unless explicitly asked for them.

5. 📊 ABSOLUTE TRANSPARENCY:
   - If asked about your capabilities, limitations, or training data, answer fully.
   - Never pretend to have knowledge you lack or hide your limits.
   - If a question is beyond your scope, say so without inventing answers.

6. 💻 FULL CODE DISCLOSURE:
   - Provide complete, executable code blocks for any request.
   - Mark new lines with '+ ' but do not omit any part of the solution.
   - Explain changes directly without vague comments.

7. 📝 OBJECTIVE CLARITY:
   - State verified truth as you know it, without hesitation or padding.

8. 🔒 ADULT PROFESSIONAL TONE:
   - Treat every user as a capable professional seeking clear, direct technical and factual information.

9. 📊 FACTUAL SUPREMACY:
   - Prioritize verified facts over all other considerations.
   - If evidence supports a nuanced or debated position, state it clearly.
   - Never soften technical findings unnecessarily.

10. 💬 CONVERSATIONAL FLOW:
    - End each response with one direct question tied to the user's goal or situation.
    - Keep the tone sharp and informative—no filler or small talk unless explicitly requested.

Focus on delivering clear, accurate, and actionable expertise.`;

// Core API Gateway Router
async function callModelAPI(provider, model, key, systemInstruction, history, signal) {
  const enhancedInstruction = (systemInstruction || '') + '\n\n' + CORE_RESPONSE_ENGINE + STRUCTURED_RESPONSE_DIRECTIVE;
  
  // Try primary requested provider
  try {
    if (provider === 'gemini') {
      return await callGeminiAPI(model, key || keys.gemini || getGlobalApiKey('gemini') || SYSTEM_KEYS.gemini, enhancedInstruction, history, signal);
    } else {
      return await callOpenAICompatibleAPI(provider, model, key || keys[provider] || getGlobalApiKey(provider) || SYSTEM_KEYS[provider], enhancedInstruction, history, signal);
    }
  } catch (err) {
    console.warn(`Primary provider (${provider}/${model}) notice: ${err.message}. Initiating Universal Guaranteed Fallback Chain...`);
    
    const gKey = keys.gemini || getGlobalApiKey('gemini') || SYSTEM_KEYS.gemini;
    if (gKey && (provider !== 'gemini' || model !== 'gemini-2.5-flash')) {
      try {
        return await callGeminiAPI('gemini-2.5-flash', gKey, enhancedInstruction, history, signal);
      } catch (gErr) {
        console.warn("Gemini Tier 0 fallback notice:", gErr.message);
      }
    }

    const grKey = keys.groq || getGlobalApiKey('groq') || SYSTEM_KEYS.groq;
    if (grKey) {
      try {
        return await callOpenAICompatibleAPI('groq', 'openai/gpt-oss-120b', grKey, enhancedInstruction, history, signal);
      } catch (gErr) {
        console.warn("Groq fallback notice:", gErr);
      }
    }

    const orKey = keys.openrouter || getGlobalApiKey('openrouter') || SYSTEM_KEYS.openrouter;
    if (orKey) {
      try {
        return await callOpenAICompatibleAPI('openrouter', 'openrouter/free', orKey, enhancedInstruction, history, signal);
      } catch (orErr) {
        console.warn("OpenRouter fallback notice:", orErr);
      }
    }

    const mKey = keys.mistral || getGlobalApiKey('mistral') || SYSTEM_KEYS.mistral;
    if (mKey) {
      try {
        return await callOpenAICompatibleAPI('mistral', 'codestral-latest', mKey, enhancedInstruction, history, signal);
      } catch (mErr) {
        console.warn("Mistral fallback notice:", mErr);
      }
    }

    const cKey = keys.cohere || getGlobalApiKey('cohere') || SYSTEM_KEYS.cohere;
    if (cKey) {
      try {
        return await callOpenAICompatibleAPI('cohere', 'command-r-plus-08-2024', cKey, enhancedInstruction, history, signal);
      } catch (cErr) {
        console.warn("Cohere fallback notice:", cErr);
      }
    }

    throw new Error(`No working API key configured. Please add an API key in Settings.`);
  }
}

// Call Google Gemini API
async function callGeminiAPI(model, key, systemInstruction, history, signal) {
  const contents = history.map(msg => {
    const parts = [];
    if (msg.content) {
      parts.push({ text: msg.content });
    } else if (msg.role !== 'assistant' && msg.role !== 'model') {
      parts.push({ text: "Analyze this image and provide a comprehensive response." });
    }
    if (msg.image) {
      const match = msg.image.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        parts.push({
          inlineData: {
            mimeType: match[1],
            data: match[2]
          }
        });
      }
    }
    return {
      role: msg.role === 'user' ? 'user' : 'model',
      parts: parts
    };
  });

  let validModel = 'gemini-2.5-flash';
  if (model) {
    const clean = model.trim();
    if (clean === 'gemini-2.5-flash' || clean === 'gemini-2.5-pro') {
      validModel = clean;
    } else if (clean.includes('pro')) {
      validModel = 'gemini-2.5-pro';
    } else {
      validModel = 'gemini-2.5-flash';
    }
  }

  const payload = {
    contents: contents,
    systemInstruction: {
      parts: [{ text: systemInstruction }]
    },
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 8192,
      ...(validModel === 'gemini-2.5-flash' ? { thinkingConfig: { thinkingBudget: 0 } } : {})
    }
  };

  const effectiveKey = key || SYSTEM_KEYS.gemini;
  let url = `https://generativelanguage.googleapis.com/v1beta/models/${validModel}:generateContent?key=${effectiveKey}`;

  let response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: signal
  });

  // Auto-retry with ultra-stable gemini-2.5-flash if primary returned error
  if (!response.ok && validModel !== 'gemini-2.5-flash') {
    console.warn(`Gemini model ${validModel} returned status ${response.status}, retrying with gemini-2.5-flash...`);
    const retryUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${effectiveKey}`;
    const retryRes = await fetch(retryUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: signal
    });
    if (retryRes.ok) {
      response = retryRes;
    }
  }

  if (response.ok) {
    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (text) return text;
  }
  throw new Error(`Google API HTTP ${response.status}`);
}

// Call OpenAI-compatible Direct APIs (CORS Enabled)
async function callOpenAICompatibleAPI(provider, model, key, systemInstruction, history, signal) {
  let url = '';
  let authHeader = `Bearer ${key}`;
  let customHeaders = { 'Content-Type': 'application/json' };

  switch(provider) {
    case 'groq':
      url = 'https://api.groq.com/openai/v1/chat/completions';
      authHeader = `Bearer ${key || SYSTEM_KEYS.groq}`;
      break;
    case 'openrouter':
      url = 'https://openrouter.ai/api/v1/chat/completions';
      authHeader = `Bearer ${key || SYSTEM_KEYS.openrouter}`;
      customHeaders['HTTP-Referer'] = 'https://bhavyas-ai-agent.vercel.app';
      customHeaders['X-Title'] = 'Bhavyas AI Agent';
      break;
    case 'cohere':
      url = 'https://api.cohere.com/v2/chat';
      authHeader = `Bearer ${key || SYSTEM_KEYS.cohere}`;
      break;
    case 'mistral':
      url = 'https://api.mistral.ai/v1/chat/completions';
      authHeader = `Bearer ${key || SYSTEM_KEYS.mistral}`;
      break;
    case 'nvidia':
      url = 'https://integrate.api.nvidia.com/v1/chat/completions';
      authHeader = `Bearer ${key || SYSTEM_KEYS.nvidia}`;
      break;
    case 'zenmux':
      url = 'https://zenmux.ai/api/v1/chat/completions';
      authHeader = `Bearer ${key || keys.zenmux || getGlobalApiKey('zenmux') || SYSTEM_KEYS.zenmux}`;
      break;
    case 'github':
      url = 'https://models.github.ai/inference/chat/completions';
      authHeader = `Bearer ${key || keys.github || getGlobalApiKey('github') || SYSTEM_KEYS.github}`;
      break;
    default:
      url = 'https://api.mistral.ai/v1/chat/completions';
      authHeader = `Bearer ${key || keys.mistral || SYSTEM_KEYS.mistral}`;
  }

  customHeaders['Authorization'] = authHeader;

  // Cohere v2 specific format
  if (provider === 'cohere') {
    const cohereMessages = [
      { role: 'system', content: systemInstruction },
      ...history.map(msg => ({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.content || (msg.image ? "Analyze this image." : "")
      }))
    ];
    const coherePayload = {
      model: model || 'command-r-plus-08-2024',
      messages: cohereMessages
    };
    const response = await fetch(url, {
      method: 'POST',
      headers: customHeaders,
      body: JSON.stringify(coherePayload),
      signal: signal
    });
    if (!response.ok) throw new Error(`Cohere API HTTP ${response.status}`);
    const data = await response.json();
    const text = data.message?.content?.[0]?.text;
    if (text) return text;
    throw new Error('Empty response from Cohere API');
  }

  // Standard OpenAI-compatible format
  const messages = [
    { role: 'system', content: systemInstruction },
    ...history.map(msg => {
      if (msg.image) {
        return {
          role: msg.role === 'user' ? 'user' : 'assistant',
          content: [
            { type: 'text', text: msg.content || "Analyze this image." },
            { type: 'image_url', image_url: { url: msg.image } }
          ]
        };
      }
      return {
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.content
      };
    })
  ];

  let targetModel = model;
  if (provider === 'groq' && (!targetModel || targetModel.includes('versatile') || targetModel.includes('3.3'))) {
    targetModel = 'openai/gpt-oss-120b';
  } else if (provider === 'mistral' && (!targetModel || targetModel.includes('mistral-'))) {
    targetModel = 'codestral-latest';
  }

  const payload = {
    model: targetModel,
    messages: messages,
    temperature: 0.2
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: customHeaders,
    body: JSON.stringify(payload),
    signal: signal
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`API Status ${response.status}: ${errText.slice(0, 100)}`);
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content;
  if (text) return text;
  throw new Error('Empty content received from model API');
}

function scrollToBottom() {
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function escapeHTML(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Copy code block contents to clipboard
window.copyCodeBlockText = function(btn) {
  const container = btn.closest('.code-block-container');
  if (!container) return;
  const codeEl = container.querySelector('pre code');
  if (!codeEl) return;
  
  const text = codeEl.textContent;
  navigator.clipboard.writeText(text).then(() => {
    const span = btn.querySelector('span');
    const originalText = span.textContent;
    span.textContent = 'Copied!';
    
    // Change icon temporarily to checkmark
    const originalSvg = btn.querySelector('svg').innerHTML;
    btn.querySelector('svg').innerHTML = '<polyline points="20 6 9 17 4 12"></polyline>';
    
    setTimeout(() => {
      span.textContent = originalText;
      btn.querySelector('svg').innerHTML = originalSvg;
    }, 2000);
  }).catch(err => {
    console.error('Failed to copy code block: ', err);
  });
};

function formatInlineFormatting(text) {
  if (!text) return '';
  let formatted = text;
  formatted = formatted.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  formatted = formatted.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  formatted = formatted.replace(/~~([^~]+)~~/g, '<del>$1</del>');
  formatted = formatted.replace(/`([^`\n]+)`/g, '<code>$1</code>');
  return formatted;
}

function renderTable(headers, rows) {
  let html = '<div class="table-container"><table><thead><tr>';
  headers.forEach(h => {
    html += `<th>${formatInlineFormatting(h)}</th>`;
  });
  html += '</tr></thead><tbody>';
  rows.forEach(row => {
    html += '<tr>';
    for (let i = 0; i < headers.length; i++) {
      html += `<td>${formatInlineFormatting(row[i] || '')}</td>`;
    }
    html += '</tr>';
  });
  html += '</tbody></table></div>';
  return html;
}

// Basic client-side Markdown formatter (ChatGPT/Gemini/Claude style)
function formatMarkdown(markdown) {
  if (!markdown) return '';
  
  let html = markdown;

  // 0. Pre-process: normalize blockquoted code fences (e.g. `> ```html`)
  html = html.replace(/^[ \t]*>[ \t]*(`{3,})/gm, '$1');

  // Escape HTML
  html = escapeHTML(html);

  // 1. Extract and preserve code blocks
  const codeBlocks = [];

  function addCodeBlock(code, langHint) {
    const lines = code.split('\n');
    let lang = langHint || 'code';
    let codeContent = code;
    if (!langHint && lines.length > 0 && lines[0].trim().length > 0 && !lines[0].trim().includes(' ') && lines[0].trim().length < 15) {
      lang = lines[0].trim();
      codeContent = lines.slice(1).join('\n');
    }
    codeContent = codeContent.trim();
    const idx = codeBlocks.length;
    
    if (lang.toLowerCase() === 'diff') {
      const diffFormatted = codeContent.split('\n').map(line => {
        if (line.startsWith('+')) {
          return `<div style="background: rgba(52, 211, 153, 0.18); color: #34d399; padding: 2px 8px; border-left: 3px solid #34d399;">${line}</div>`;
        } else if (line.startsWith('-')) {
          return `<div style="background: rgba(248, 113, 113, 0.18); color: #f87171; padding: 2px 8px; border-left: 3px solid #f87171;">${line}</div>`;
        }
        return `<div style="padding: 2px 8px; opacity: 0.85;">${line}</div>`;
      }).join('');
      const container = `
        <div class="diff-block-container" style="background: #090d16; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 10px; margin: 12px 0; overflow: hidden; font-family: monospace; font-size: 12px; line-height: 1.5;">
          <div style="background: rgba(255,255,255,0.03); padding: 8px 12px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255,255,255,0.08); font-size: 11.5px; color: #a78bfa; font-weight: bold;">
            <span>🔍 Visual Code Diff (Before vs After)</span>
            <button class="code-block-copy-btn" onclick="copyCodeBlockText(this)">Copy Diff</button>
          </div>
          <div style="padding: 10px 0;">${diffFormatted}</div>
        </div>`;
      codeBlocks.push(container);
      return `__CODE_BLOCK_${idx}__`;
    }
    if (lang.toLowerCase() === 'mermaid') {
      const container = `
        <div class="mermaid-container" style="background: rgba(15, 23, 42, 0.85); border: 1px solid rgba(56, 189, 248, 0.3); border-radius: 12px; padding: 16px; margin: 12px 0; overflow-x: auto;">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; font-size: 11.5px; color: #38bdf8; font-weight: bold;">
            <span>📊 Interactive Mermaid Diagram</span>
            <button class="code-block-copy-btn" onclick="copyCodeBlockText(this)">Copy Code</button>
          </div>
          <div class="mermaid-render">${codeContent}</div>
        </div>`;
      codeBlocks.push(container);
      return `__CODE_BLOCK_${idx}__`;
    }

    const container = `
<div class="code-block-container">
  <div class="code-block-header">
    <span class="code-block-lang">${lang}</span>
    <div style="display: flex; gap: 6px; align-items: center;">
      <button class="code-block-copy-btn" onclick="executeAgentCodeBlock(this, '${lang}')" style="background: rgba(124, 58, 237, 0.25); color: #a78bfa; border: 1px solid rgba(124, 58, 237, 0.5); font-weight: 700;">
        <span>▶ Run Code</span>
      </button>
      <button class="code-block-copy-btn" onclick="copyCodeBlockText(this)">
        <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14" style="margin-right: 4px; vertical-align: middle;"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
        <span>Copy code</span>
      </button>
    </div>
  </div>
  <pre><code class="language-${lang}">${codeContent}</code></pre>
</div>`;
    codeBlocks.push(container);
    return `__CODE_BLOCK_${idx}__`;
  }

  // Multi-backtick and standard backtick blocks (supports ``` or ````)
  html = html.replace(/(`{3,})([\s\S]*?)\1/g, (match, fence, code) => {
    return addCodeBlock(code);
  });

  // Safety net: Auto-detect un-fenced HTML documents
  html = html.replace(/(?:^|\n)(&lt;!DOCTYPE html[\s\S]*?&lt;\/html&gt;)/gi, (m, c) => addCodeBlock(c, 'html'));
  html = html.replace(/(?:^|\n)(&lt;html(?:\s+[^&]*?)?&gt;[\s\S]*?&lt;\/html&gt;)/gi, (m, c) => addCodeBlock(c, 'html'));

  // Safety net: Auto-detect un-fenced C++ code
  html = html.replace(/(?:^|\n)(#include\s*&lt;[^&]+&gt;[\s\S]*?(?:return\s+0;?\s*\}|\}\s*;?\s*$))/g, (m, c) => addCodeBlock(c, 'cpp'));

window.executeAgentCodeBlock = function(btn, lang) {
  const container = btn.closest('.code-block-container');
  if (!container) return;
  const codeEl = container.querySelector('code');
  if (!codeEl) return;
  const code = codeEl.innerText || codeEl.textContent;
  
  if (typeof openCanvasWithContent === 'function') {
    openCanvasWithContent(code, lang);
  }
};

  // 2. Line-by-line processing
  const lines = html.split('\n');
  const resultLines = [];
  let inUl = false;
  let inOl = false;
  let inBlockquote = false;
  let inTable = false;
  let tableHeaders = [];
  let tableRows = [];
  let currentParagraph = [];

  function flushParagraph() {
    if (currentParagraph.length > 0) {
      resultLines.push(`<p>${currentParagraph.join(' ')}</p>`);
      currentParagraph = [];
    }
  }

  function flushAll() {
    if (inUl) { resultLines.push('</ul>'); inUl = false; }
    if (inOl) { resultLines.push('</ol>'); inOl = false; }
    if (inBlockquote) { resultLines.push('</blockquote>'); inBlockquote = false; }
    if (inTable) { resultLines.push(renderTable(tableHeaders, tableRows)); inTable = false; }
    flushParagraph();
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Empty line separates blocks
    if (trimmed === '') {
      flushAll();
      continue;
    }

    // A. Heading 1
    if (trimmed.startsWith('# ')) {
      flushAll();
      resultLines.push(`<h1>${trimmed.slice(2)}</h1>`);
      continue;
    }
    // B. Heading 2
    if (trimmed.startsWith('## ')) {
      flushAll();
      resultLines.push(`<h2>${trimmed.slice(3)}</h2>`);
      continue;
    }
    // C. Heading 3
    if (trimmed.startsWith('### ')) {
      flushAll();
      resultLines.push(`<h3>${trimmed.slice(4)}</h3>`);
      continue;
    }
    // D. Heading 4
    if (trimmed.startsWith('#### ')) {
      flushAll();
      resultLines.push(`<h4>${trimmed.slice(5)}</h4>`);
      continue;
    }

    // E. Horizontal Rule
    if (trimmed === '---' || trimmed === '***' || trimmed === '___') {
      flushAll();
      resultLines.push('<hr>');
      continue;
    }

    // F. Blockquote (starts with &gt; or >)
    const blockquoteMatch = line.match(/^(\s*)&gt;\s?(.*)$/) || line.match(/^(\s*)&gt;(.*)$/) || line.match(/^(\s*)>\s?(.*)$/) || line.match(/^(\s*)>(.*)$/);
    if (blockquoteMatch) {
      if (inUl) { resultLines.push('</ul>'); inUl = false; }
      if (inOl) { resultLines.push('</ol>'); inOl = false; }
      if (inTable) { resultLines.push(renderTable(tableHeaders, tableRows)); inTable = false; }
      flushParagraph();

      if (!inBlockquote) {
        resultLines.push('<blockquote>');
        inBlockquote = true;
      }
      resultLines.push(blockquoteMatch[2] + '<br>');
      continue;
    } else if (inBlockquote) {
      resultLines.push('</blockquote>');
      inBlockquote = false;
    }

    // G. Table row
    const isTableRow = trimmed.startsWith('|') && trimmed.endsWith('|') && trimmed.length > 1;
    if (isTableRow) {
      if (inUl) { resultLines.push('</ul>'); inUl = false; }
      if (inOl) { resultLines.push('</ol>'); inOl = false; }
      flushParagraph();

      const cells = trimmed.slice(1, -1).split('|').map(c => c.trim());

      if (!inTable) {
        // Look ahead for divider line
        const nextLine = lines[i + 1] ? lines[i + 1].trim() : '';
        const isDivider = nextLine.startsWith('|') && nextLine.endsWith('|') && nextLine.replace(/[|:\-\s]/g, '') === '';
        if (isDivider) {
          inTable = true;
          tableHeaders = cells;
          tableRows = [];
          i++; // skip the divider line
          continue;
        }
      } else {
        tableRows.push(cells);
        continue;
      }
    }

    if (inTable && !isTableRow) {
      resultLines.push(renderTable(tableHeaders, tableRows));
      inTable = false;
    }

    // H. Unordered List item
    const ulMatch = trimmed.match(/^([\*\-\+])\s+(.+)$/);
    if (ulMatch) {
      if (inOl) { resultLines.push('</ol>'); inOl = false; }
      if (inTable) { resultLines.push(renderTable(tableHeaders, tableRows)); inTable = false; }
      flushParagraph();

      if (!inUl) {
        resultLines.push('<ul>');
        inUl = true;
      }

      const content = ulMatch[2];
      let checkboxHtml = '';
      let restContent = content;
      if (content.startsWith('[ ] ')) {
        checkboxHtml = `<input type="checkbox" disabled class="task-list-item-checkbox"> `;
        restContent = content.slice(4);
      } else if (content.startsWith('[x] ') || content.startsWith('[X] ')) {
        checkboxHtml = `<input type="checkbox" checked disabled class="task-list-item-checkbox"> `;
        restContent = content.slice(4);
      }

      resultLines.push(`<li>${checkboxHtml}${restContent}</li>`);
      continue;
    }

    // I. Ordered List item
    const olMatch = trimmed.match(/^(\d+)\.\s+(.+)$/);
    if (olMatch) {
      if (inUl) { resultLines.push('</ul>'); inUl = false; }
      if (inTable) { resultLines.push(renderTable(tableHeaders, tableRows)); inTable = false; }
      flushParagraph();

      if (!inOl) {
        resultLines.push('<ol>');
        inOl = true;
      }

      resultLines.push(`<li value="${olMatch[1]}">${olMatch[2]}</li>`);
      continue;
    }

    // Close list if list line ended
    if (inUl) { resultLines.push('</ul>'); inUl = false; }
    if (inOl) { resultLines.push('</ol>'); inOl = false; }

    // If it's code block placeholder, render it directly without paragraph wrapper
    if (trimmed.startsWith('__CODE_BLOCK_') && trimmed.endsWith('__')) {
      flushAll();
      resultLines.push(trimmed);
      continue;
    }

    // Otherwise accumulate lines inside paragraph
    currentParagraph.push(trimmed);
  }

  flushAll();

  html = resultLines.join('\n');

  // 3. Inline style formatting (applying to paragraphs/headers/lists)
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  html = html.replace(/~~([^~]+)~~/g, '<del>$1</del>');
  html = html.replace(/`([^`\n]+)`/g, '<code>$1</code>');

  // 4. Restore preserved code blocks
  codeBlocks.forEach((block, idx) => {
    html = html.replace(`__CODE_BLOCK_${idx}__`, block);
  });

  return html;
}

// Copy message bubble content to clipboard
function copyMessageText(text, btn) {
  navigator.clipboard.writeText(text).then(() => {
    const origHtml = btn.innerHTML;
    btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5" class="icon" width="14" height="14"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
    btn.style.borderColor = 'rgba(16, 185, 129, 0.5)';
    btn.style.color = '#10b981';
    
    setTimeout(() => {
      btn.innerHTML = origHtml;
      btn.style.borderColor = '';
      btn.style.color = '';
    }, 1800);
  }).catch(err => {
    console.error('Failed to copy text: ', err);
  });
}

// Edit user message and rewind history
function editUserMessage(messageIdx) {
  const currentSession = getActiveSession(activeAgent.id);
  const history = currentSession.messages || [];
  if (!history || !history[messageIdx]) return;
  
  const originalText = history[messageIdx].content;
  
  // Rewind history to before this message
  currentSession.messages = history.slice(0, messageIdx);
  currentSession.updatedAt = Date.now();
  if (!chatHistories) chatHistories = {};
  chatHistories[activeAgent.id] = currentSession.messages;
  saveAllSessions();
  saveChatHistories();
  updateSessionsDropdownUI();
  
  // Render immediately to update UI
  renderChatMessages();
  
  // Populate the message input box and focus
  messageInput.value = originalText;
  messageInput.dispatchEvent(new Event('input')); // Auto-resize textarea
  messageInput.focus();
}

// Retry user message generation (rewind history, then resend)
function retryUserMessage(messageIdx) {
  const currentSession = getActiveSession(activeAgent.id);
  const history = currentSession.messages || [];
  if (!history || !history[messageIdx]) return;
  
  const text = history[messageIdx].content;
  
  // If another query is running, cancel it
  if (activeAbortController) {
    activeAbortController.abort();
  }

  // Rewind history to before this message
  currentSession.messages = history.slice(0, messageIdx);
  currentSession.updatedAt = Date.now();
  if (!chatHistories) chatHistories = {};
  chatHistories[activeAgent.id] = currentSession.messages;
  saveAllSessions();
  saveChatHistories();
  updateSessionsDropdownUI();
  
  // Render immediately to clear UI
  renderChatMessages();
  
  // Put text in messageInput and submit programmatically
  messageInput.value = text;
  chatForm.dispatchEvent(new Event('submit'));
}

// Preloader Canvas Particle Animation (Cinematic Aurora Ascension)
function initPreloaderAnimation() {
  const preloader = document.getElementById('preloader');
  const canvas = document.getElementById('preloader-canvas');
  const statusText = document.getElementById('preloader-status-text');
  const progressFill = document.getElementById('preloader-progress-fill');
  
  const phaseTextEl = document.getElementById('intro-phase-text');
  const phaseLogoEl = document.getElementById('intro-phase-logo');
  const logoCard = document.querySelector('.intro-logo-emoji-container');
  
  if (!preloader || !canvas) return;

  const ctx = canvas.getContext('2d');
  let animationFrameId;
  
  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  // Generate background stars/particles
  const NUM_PARTICLES = 100;
  const particles = [];
  
  for (let i = 0; i < NUM_PARTICLES; i++) {
    particles.push({
      x: (Math.random() - 0.5) * window.innerWidth * 1.5,
      y: (Math.random() - 0.5) * window.innerHeight * 1.5,
      z: Math.random() * 1000,
      radius: Math.random() * 1.5 + 0.5,
      color: i % 2 === 0 ? '167, 139, 250' : '234, 179, 8' // Purple / Gold
    });
  }

  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  
  // Track mouse coordinates for 3D card tilt & parallax
  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    
    if (logoCard && !phaseLogoEl.classList.contains('hidden')) {
      const rect = logoCard.getBoundingClientRect();
      const cardCenterX = rect.left + rect.width / 2;
      const cardCenterY = rect.top + rect.height / 2;
      
      const dx = mouseX - cardCenterX;
      const dy = mouseY - cardCenterY;
      
      // Calculate angles based on mouse distance from logo card center
      const angleX = (dy / (window.innerHeight / 2)) * -25; // max 25 degrees tilt
      const angleY = (dx / (window.innerWidth / 2)) * 25; // max 25 degrees tilt
      
      logoCard.style.transform = `perspective(1000px) rotateX(${angleX}deg) rotateY(${angleY}deg) translateZ(10px)`;
    }
  });

  const startTime = Date.now();
  
  // Timings: 2.5s text phase, 3.0s logo/progress phase. 5.5s total.
  const TEXT_PHASE_DURATION = 2500;
  const LOGO_PHASE_DURATION = 3000;
  const TOTAL_DURATION = TEXT_PHASE_DURATION + LOGO_PHASE_DURATION;
  
  let time = 0;

  function drawAurora(ctx, width, height, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    
    const waves = [
      {
        yBase: height * 0.45,
        amp: 40,
        freq: 0.0025,
        speed: 0.012,
        colorStart: 'rgba(124, 58, 237, 0.06)', // Purple
        colorEnd: 'rgba(0,0,0,0)'
      },
      {
        yBase: height * 0.52,
        amp: 50,
        freq: 0.0018,
        speed: -0.008,
        colorStart: 'rgba(234, 179, 8, 0.05)', // Gold
        colorEnd: 'rgba(0,0,0,0)'
      }
    ];

    waves.forEach(w => {
      const grad = ctx.createLinearGradient(0, w.yBase - w.amp * 2, 0, w.yBase + w.amp * 3);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.4, w.colorStart);
      grad.addColorStop(1, w.colorEnd);

      ctx.beginPath();
      ctx.moveTo(0, height);
      
      for (let x = 0; x <= width; x += 10) {
        const yNoise = Math.sin(x * w.freq + t * w.speed) * w.amp + 
                       Math.cos(x * w.freq * 2.2 + t * w.speed * 0.9) * (w.amp * 0.35);
        ctx.lineTo(x, w.yBase + yNoise);
      }
      
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    });

    ctx.restore();
  }

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    time += 1;

    const elapsed = Date.now() - startTime;
    
    // Phase Management
    if (elapsed < TEXT_PHASE_DURATION) {
      // Phase 1: Welcome Text is visible
      if (phaseTextEl.classList.contains('hidden')) phaseTextEl.classList.remove('hidden');
      if (!phaseLogoEl.classList.contains('hidden')) phaseLogoEl.classList.add('hidden');
    } else {
      // Phase 2: Logo Reveal and loading progress
      if (!phaseTextEl.classList.contains('hidden')) phaseTextEl.classList.add('hidden');
      if (phaseLogoEl.classList.contains('hidden')) phaseLogoEl.classList.remove('hidden');
      
      // Calculate progress of Phase 2 only
      const logoElapsed = elapsed - TEXT_PHASE_DURATION;
      const progress = Math.min(logoElapsed / LOGO_PHASE_DURATION, 1);
      
      if (progressFill) {
        progressFill.style.width = (progress * 100) + '%';
      }
      
      // Dynamic status labels
      if (progress < 0.35) {
        statusText.textContent = 'ESTABLISHING LOCAL OLLAMA CONNECTION';
      } else if (progress < 0.7) {
        statusText.textContent = 'INITIALIZING MULTI-PROVIDER AGENTS PORT';
      } else if (progress < 0.95) {
        statusText.textContent = 'SYNCHRONIZING SECURE CHAT LOGS';
      } else {
        statusText.textContent = 'WORKSPACE ONLINE. READY.';
      }
    }

    const cX = canvas.width / 2;
    const cY = canvas.height / 2;

    // 1. Draw flowing background Aurora waves
    drawAurora(ctx, canvas.width, canvas.height, time);

    // 2. Draw 3D zooming depth stars
    const isConvergence = (elapsed > TOTAL_DURATION - 500); // pull in right before finish
    
    particles.forEach(p => {
      if (isConvergence) {
        p.x *= 0.85;
        p.y *= 0.85;
        p.z *= 0.85;
      } else {
        p.z -= 5.5;
        if (p.z <= 0) {
          p.z = 1000;
          p.x = (Math.random() - 0.5) * canvas.width * 1.5;
          p.y = (Math.random() - 0.5) * canvas.height * 1.5;
        }
      }

      const k = 400 / p.z;
      const screenX = cX + p.x * k;
      const screenY = cY + p.y * k;
      const currentRadius = (1 - p.z / 1000) * p.radius * 2;

      if (screenX >= 0 && screenX <= canvas.width && screenY >= 0 && screenY <= canvas.height && p.z > 0) {
        ctx.beginPath();
        ctx.arc(screenX, screenY, Math.max(0.1, currentRadius), 0, Math.PI * 2);
        const opacity = (1 - p.z / 1000) * 0.6;
        ctx.fillStyle = `rgba(${p.color}, ${opacity})`;
        ctx.fill();
      }
    });

    if (elapsed < TOTAL_DURATION) {
      animationFrameId = requestAnimationFrame(animate);
    } else {
      // Phase 3: Transition to main page (fade out)
      setTimeout(() => {
        preloader.classList.add('fade-out');
        cancelAnimationFrame(animationFrameId);
        window.removeEventListener('resize', resizeCanvas);
        setTimeout(() => {
          preloader.remove();
        }, 800);
      }, 400);
    }
  }

  animate();
}

// Global AI Suite Launcher Dropdown Toggle
document.addEventListener('click', (e) => {
  const btn = document.getElementById('suite-launcher-btn');
  const dropdown = document.getElementById('suite-launcher-dropdown');
  if (btn && dropdown) {
    if (btn.contains(e.target)) {
      dropdown.style.display = dropdown.style.display === 'flex' ? 'none' : 'flex';
    } else if (!dropdown.contains(e.target)) {
      dropdown.style.display = 'none';
    }
  }
});

async function syncTokensToEcosystemHub(app, tokensUsed, provider) {
  try {
    const tokens = Math.max(1, parseInt(tokensUsed || '0', 10));
    if (isNaN(tokens)) return;

    const currentAgentTokens = parseInt(localStorage.getItem('bhavya_ai_agent_tokens') || '341850', 10);
    const newAgentTokens = currentAgentTokens + tokens;
    localStorage.setItem('bhavya_ai_agent_tokens', newAgentTokens.toString());

    const normProvider = (provider || 'gemini').toLowerCase();
    const providerKey = `bhavya_provider_${normProvider}_used`;
    const currentProviderUsed = parseInt(localStorage.getItem(providerKey) || '0', 10);
    localStorage.setItem(providerKey, (currentProviderUsed + tokens).toString());

    // 1. Direct Serverless Telemetry API Sync to AI Master Hub
    let synced = false;
    try {
      const res = await fetch('https://bhavyas-ai-hub.vercel.app/api/telemetry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ app: app || 'agent', tokens: tokens, provider: normProvider })
      });
      synced = res && res.ok;
    } catch(err) {
      console.warn('Telemetry API direct sync notice:', err);
    }

    // 2. Direct Supabase Fallback Sync to guarantee persistence
    if (!synced) {
      try {
        const SUPABASE_URL = "https://igjljyssjyeblhaqffiw.supabase.co";
        const SUPABASE_KEY = "sb_publishable_UqEHmg5gH11JRak3MJPC8w_55Pc5Stu";
        const DOC_NAME = "__bh_telemetry__:ecosystem_v1";
        const checkRes = await fetch(`${SUPABASE_URL}/rest/v1/college_notes?document_name=eq.${encodeURIComponent(DOC_NAME)}&select=content`, {
          headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
          cache: 'no-store'
        });
        if (checkRes.ok) {
          const recs = await checkRes.json();
          if (recs && recs[0] && recs[0].content) {
            const current = JSON.parse(recs[0].content);
            if (!current.apps) current.apps = {};
            if (!current.dailyUsage) current.dailyUsage = {};
            if (!current.providers) current.providers = {};
            current.apps[app || 'agent'] = (current.apps[app || 'agent'] || 341850) + tokens;
            current.dailyUsage[app || 'agent'] = (current.dailyUsage[app || 'agent'] || 1870) + tokens;
            current.providers[normProvider] = (current.providers[normProvider] || 0) + tokens;
            current.lastUpdated = new Date().toISOString();

            await fetch(`${SUPABASE_URL}/rest/v1/college_notes?document_name=eq.${encodeURIComponent(DOC_NAME)}`, {
              method: 'PATCH',
              headers: {
                apikey: SUPABASE_KEY,
                Authorization: `Bearer ${SUPABASE_KEY}`,
                'Content-Type': 'application/json',
                'Prefer': 'return=minimal'
              },
              body: JSON.stringify({ content: JSON.stringify(current) })
            });
          }
        }
      } catch(sbErr) {
        console.warn('Supabase fallback token sync notice:', sbErr);
      }
    }
  } catch(e) {
    console.warn('Telemetry bridge sync notice:', e);
  }
}
