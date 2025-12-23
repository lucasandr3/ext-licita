/**
 * Popup Script - LicitaIA
 * Gerencia interface com tiles e modo dark/claro
 */

// Estado
let currentTheme = 'light';
let currentColor = null;
let selectedColor = null;

// Paleta de cores predefinidas (estilo Angular Material)
const colorPalette = [
  { name: 'Azul', value: '#2563eb', dark: '#1d4ed8', light: '#3b82f6', lighter: '#60a5fa' },
  { name: 'Roxo', value: '#7c3aed', dark: '#6d28d9', light: '#8b5cf6', lighter: '#a78bfa' },
  { name: 'Rosa', value: '#db2777', dark: '#be185d', light: '#ec4899', lighter: '#f472b6' },
  { name: 'Vermelho', value: '#dc2626', dark: '#b91c1c', light: '#ef4444', lighter: '#f87171' },
  { name: 'Laranja', value: '#ea580c', dark: '#c2410c', light: '#f97316', lighter: '#fb923c' },
  { name: 'Âmbar', value: '#d97706', dark: '#b45309', light: '#f59e0b', lighter: '#fbbf24' },
  { name: 'Verde', value: '#059669', dark: '#047857', light: '#10b981', lighter: '#34d399' },
  { name: 'Esmeralda', value: '#047857', dark: '#065f46', light: '#10b981', lighter: '#6ee7b7' },
  { name: 'Ciano', value: '#0891b2', dark: '#0e7490', light: '#06b6d4', lighter: '#22d3ee' },
  { name: 'Azul Claro', value: '#0284c7', dark: '#0369a1', light: '#0ea5e9', lighter: '#38bdf8' },
  { name: 'Indigo', value: '#4f46e5', dark: '#4338ca', light: '#6366f1', lighter: '#818cf8' },
  { name: 'Violeta', value: '#7c3aed', dark: '#6d28d9', light: '#8b5cf6', lighter: '#a78bfa' }
];

// URLs das ferramentas
const toolUrls = {
  oportunidades: 'popup-window.html#oportunidades',
  analyze: 'popup-window.html#upload',
  list: 'popup-window.html#list',
  autofill: 'popup-window.html#autofill',
  prices: 'popup-window.html#prices',
  options: 'popup-window.html#config'
};

// Elementos DOM
const elements = {
  themeToggle: document.getElementById('theme-toggle'),
  themeIcon: document.getElementById('theme-icon'),
  colorPickerBtn: document.getElementById('color-picker-btn'),
  colorPickerModal: document.getElementById('color-picker-modal'),
  colorPickerClose: document.getElementById('color-picker-close'),
  colorOptions: document.getElementById('color-options'),
  colorApply: document.getElementById('color-apply'),
  colorReset: document.getElementById('color-reset'),
  body: document.body,
  planBadge: document.getElementById('plan-badge'),
  usage: document.getElementById('usage'),
  licenseStatusDisplay: document.getElementById('license-status-display'),
  tileCards: document.querySelectorAll('.tile-card'),
  tilesGrid: document.getElementById('tiles-grid'),
  licenseFormContainer: document.getElementById('license-form-container'),
  licenseForm: document.getElementById('license-form'),
  licenseKeyInput: document.getElementById('license-key-input'),
  licenseSuccessMessage: document.getElementById('license-success-message'),
  licenseErrorMessage: document.getElementById('license-error-message'),
  licenseErrorText: document.getElementById('license-error-text')
};

// Carrega cor imediatamente (antes do DOM estar pronto) para evitar flash
(async () => {
  try {
    const result = await chrome.storage.local.get(['themeColor']);
    const color = result.themeColor || colorPalette[0];
    
    // Aplica cor imediatamente
    const root = document.documentElement;
    root.style.setProperty('--primary-color', color.value);
    root.style.setProperty('--primary-dark', color.dark);
    root.style.setProperty('--primary-light', color.light);
    root.style.setProperty('--primary-lighter', color.lighter);
  } catch (error) {
    console.error('Erro ao carregar cor inicial:', error);
  }
})();

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
  initialize();
  
  // Listener para atualizações de licença
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === 'LICENSE_UPDATED') {
      checkLicenseAndToggleUI();
      loadUserInfo();
    }
  });
});

/**
 * Inicializa o popup
 */
async function initialize() {
  // Verifica primeiro uso e abre onboarding
  const firstUse = await checkFirstUse();
  if (firstUse) {
    return; // Para execução, onboarding foi aberto
  }
  
  // Carrega tema salvo
  await loadTheme();
  
  // Carrega cor salva
  await loadColor();
  
  // Renderiza opções de cor
  renderColorOptions();
  
  // Configura event listeners
  setupEventListeners();
  
  // Verifica licença e mostra/esconde elementos apropriados
  await checkLicenseAndToggleUI();
  
  // Carrega informações do usuário
  await loadUserInfo();
}

/**
 * Verifica se é primeiro uso e abre onboarding
 * Retorna true se é primeiro uso (e popup deve parar)
 */
async function checkFirstUse() {
  const { onboardingCompleted } = await chrome.storage.local.get(['onboardingCompleted']);
  
  if (!onboardingCompleted) {
    // Abre onboarding em nova aba
    const url = chrome.runtime.getURL('onboarding/onboarding.html');
    await chrome.tabs.create({ url, active: true });
    
    // Fecha o popup
    window.close();
    
    return true;
  }
  
  return false;
}

/**
 * Configura event listeners
 */
function setupEventListeners() {
  // Toggle de tema
  if (elements.themeToggle) {
    elements.themeToggle.addEventListener('click', toggleTheme);
  }
  
  // Botão de seletor de cores
  if (elements.colorPickerBtn) {
    elements.colorPickerBtn.addEventListener('click', openColorPicker);
  }
  
  // Fechar modal de cores
  if (elements.colorPickerClose) {
    elements.colorPickerClose.addEventListener('click', closeColorPicker);
  }
  
  // Fechar modal clicando fora
  if (elements.colorPickerModal) {
    elements.colorPickerModal.addEventListener('click', (e) => {
      if (e.target === elements.colorPickerModal) {
        closeColorPicker();
      }
    });
  }
  
  // Aplicar cor
  if (elements.colorApply) {
    elements.colorApply.addEventListener('click', applyColor);
  }
  
  // Redefinir cor
  if (elements.colorReset) {
    elements.colorReset.addEventListener('click', resetColor);
  }
  
  // Cliques nos tiles
  if (elements.tileCards && elements.tileCards.length > 0) {
    elements.tileCards.forEach(tile => {
      tile.addEventListener('click', (e) => {
        const tool = e.currentTarget.getAttribute('data-tool');
        openTool(tool);
      });
    });
  }

  // Formulário de licença
  if (elements.licenseForm) {
    elements.licenseForm.addEventListener('submit', handleLicenseSubmit);
  }
}

/**
 * Alterna entre tema claro e escuro
 */
async function toggleTheme() {
  currentTheme = currentTheme === 'light' ? 'dark' : 'light';
  applyTheme(currentTheme);
  await saveTheme(currentTheme);
}

/**
 * Aplica tema ao documento
 */
function applyTheme(theme) {
  if (theme === 'dark') {
    elements.body.classList.add('dark');
    elements.themeIcon.textContent = 'light_mode';
    elements.themeToggle.title = 'Alternar para tema claro';
  } else {
    elements.body.classList.remove('dark');
    elements.themeIcon.textContent = 'dark_mode';
    elements.themeToggle.title = 'Alternar para tema escuro';
  }
}

/**
 * Carrega tema salvo
 */
async function loadTheme() {
  try {
    const result = await chrome.storage.local.get(['theme']);
    if (result.theme) {
      currentTheme = result.theme;
    } else {
      // Detecta preferência do sistema
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      currentTheme = prefersDark ? 'dark' : 'light';
    }
    applyTheme(currentTheme);
  } catch (error) {
    console.error('Erro ao carregar tema:', error);
  }
}

/**
 * Salva tema
 */
async function saveTheme(theme) {
  try {
    await chrome.storage.local.set({ theme });
  } catch (error) {
    console.error('Erro ao salvar tema:', error);
  }
}

/**
 * Abre ferramenta em nova aba
 */
async function openTool(tool) {
  // Verifica licença para ferramentas que requerem API
  const requiresLicense = ['oportunidades', 'analyze', 'list', 'prices'];
  if (requiresLicense.includes(tool)) {
    const result = await chrome.storage.local.get(['licenseValid', 'licenseExpires']);
    const isLicenseValid = result.licenseValid || false;
    
    if (!isLicenseValid) {
      alert('Licença não ativada. Por favor, ative sua licença em Configurações para usar esta ferramenta.');
      // Abre configurações
      chrome.runtime.openOptionsPage();
      window.close();
      return;
    }
    
    // Verifica se expirou
    if (result.licenseExpires) {
      const expiresDate = new Date(result.licenseExpires);
      if (expiresDate < new Date()) {
        alert('Sua licença expirou. Por favor, renove sua licença em Configurações.');
        chrome.runtime.openOptionsPage();
        window.close();
        return;
      }
    }
  }
  
  const url = toolUrls[tool];
  if (!url) {
    console.error('Ferramenta não encontrada:', tool);
    return;
  }
  
  try {
    // Constrói URL completa
    const fullUrl = chrome.runtime.getURL(url);
    
    // Verifica se já existe uma aba aberta com essa ferramenta
    const tabs = await chrome.tabs.query({ url: fullUrl });
    
    if (tabs.length > 0) {
      // Se já existe, foca na aba existente
      await chrome.tabs.update(tabs[0].id, { active: true });
      await chrome.windows.update(tabs[0].windowId, { focused: true });
    } else {
      // Cria nova aba
      await chrome.tabs.create({
        url: fullUrl,
        active: true
      });
    }
    
    // Fecha o popup
    window.close();
  } catch (error) {
    console.error('Erro ao abrir ferramenta:', error);
    alert(`Erro ao abrir ${tool}: ${error.message}`);
  }
}

/**
 * Renderiza opções de cores
 */
function renderColorOptions() {
  if (!elements.colorOptions) return;
  
  elements.colorOptions.innerHTML = '';
  
  colorPalette.forEach((color, index) => {
    const colorOption = document.createElement('div');
    colorOption.className = 'color-option';
    colorOption.style.background = color.value;
    colorOption.dataset.index = index;
    colorOption.title = color.name;
    
    // Marca a cor atual como selecionada
    if (currentColor && currentColor.value === color.value) {
      colorOption.classList.add('selected');
      selectedColor = color;
    }
    
    colorOption.addEventListener('click', () => {
      // Remove seleção anterior
      document.querySelectorAll('.color-option').forEach(opt => {
        opt.classList.remove('selected');
      });
      
      // Adiciona seleção à cor clicada
      colorOption.classList.add('selected');
      selectedColor = color;
    });
    
    elements.colorOptions.appendChild(colorOption);
  });
}

/**
 * Abre modal de seletor de cores
 */
function openColorPicker() {
  if (elements.colorPickerModal) {
    elements.colorPickerModal.classList.add('active');
    selectedColor = currentColor;
    renderColorOptions();
  }
}

/**
 * Fecha modal de seletor de cores
 */
function closeColorPicker() {
  if (elements.colorPickerModal) {
    elements.colorPickerModal.classList.remove('active');
  }
}

/**
 * Aplica cor selecionada
 */
async function applyColor() {
  if (selectedColor) {
    currentColor = selectedColor;
    applyColorTheme(currentColor);
    await saveColor(currentColor);
    closeColorPicker();
  }
}

/**
 * Redefine cor para o padrão
 */
async function resetColor() {
  currentColor = colorPalette[0]; // Azul padrão
  selectedColor = currentColor;
  applyColorTheme(currentColor);
  await saveColor(currentColor);
  renderColorOptions();
}

/**
 * Aplica esquema de cores ao documento
 */
function applyColorTheme(color) {
  if (!color) return;
  
  // Aplica no documentElement e body para garantir que funcione
  const root = document.documentElement;
  const body = document.body;
  
  root.style.setProperty('--primary-color', color.value);
  root.style.setProperty('--primary-dark', color.dark);
  root.style.setProperty('--primary-light', color.light);
  root.style.setProperty('--primary-lighter', color.lighter);
  
  body.style.setProperty('--primary-color', color.value);
  body.style.setProperty('--primary-dark', color.dark);
  body.style.setProperty('--primary-light', color.light);
  body.style.setProperty('--primary-lighter', color.lighter);
}

/**
 * Carrega cor salva
 */
async function loadColor() {
  try {
    const result = await chrome.storage.local.get(['themeColor']);
    if (result.themeColor) {
      currentColor = result.themeColor;
    } else {
      // Cor padrão
      currentColor = colorPalette[0];
    }
    applyColorTheme(currentColor);
  } catch (error) {
    console.error('Erro ao carregar cor:', error);
    currentColor = colorPalette[0];
    applyColorTheme(currentColor);
  }
}

/**
 * Salva cor
 */
async function saveColor(color) {
  try {
    await chrome.storage.local.set({ themeColor: color });
  } catch (error) {
    console.error('Erro ao salvar cor:', error);
  }
}

/**
 * Verifica licença e mostra/esconde elementos apropriados
 */
async function checkLicenseAndToggleUI() {
  try {
    const result = await chrome.storage.local.get(['licenseValid', 'licenseExpires']);
    const isLicenseValid = result.licenseValid || false;
    let isLicenseActive = false;

    if (isLicenseValid) {
      // Verifica se expirou
      if (result.licenseExpires) {
        const expiresDate = new Date(result.licenseExpires);
        isLicenseActive = expiresDate >= new Date();
      } else {
        isLicenseActive = true;
      }
    }

    // Mostra/esconde elementos baseado no status da licença
    if (elements.tilesGrid) {
      elements.tilesGrid.style.display = isLicenseActive ? 'grid' : 'none';
    }
    
    if (elements.licenseFormContainer) {
      elements.licenseFormContainer.style.display = isLicenseActive ? 'none' : 'flex';
    }
  } catch (error) {
    console.error('Erro ao verificar licença:', error);
    // Em caso de erro, mostra o formulário de licença
    if (elements.tilesGrid) {
      elements.tilesGrid.style.display = 'none';
    }
    if (elements.licenseFormContainer) {
      elements.licenseFormContainer.style.display = 'flex';
    }
  }
}

/**
 * Valida chave de licença
 */
async function validateLicenseKey(key) {
  const cleanKey = key.trim().toUpperCase();
  
  if (cleanKey.length < 20) {
    return { valid: false, error: 'Chave de licença muito curta' };
  }
  
  // Aceita tanto LICITAIA- quanto LICITAAI-
  if (!cleanKey.startsWith('LICITAIA-') && !cleanKey.startsWith('LICITAAI-')) {
    return { valid: false, error: 'Formato de chave inválido. Deve começar com LICITAIA- ou LICITAAI-' };
  }
  
  // Simula validação bem-sucedida
  // Em produção, isso deve vir do servidor
  return {
    valid: true,
    expires: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString() // 1 ano
  };
}

/**
 * Processa envio do formulário de licença
 */
async function handleLicenseSubmit(e) {
  e.preventDefault();
  
  const licenseKey = elements.licenseKeyInput.value.trim();
  
  // Esconde mensagens anteriores
  if (elements.licenseSuccessMessage) {
    elements.licenseSuccessMessage.style.display = 'none';
  }
  if (elements.licenseErrorMessage) {
    elements.licenseErrorMessage.style.display = 'none';
  }
  
  if (!licenseKey) {
    showLicenseError('Por favor, informe a chave de licença');
    return;
  }
  
  try {
    // Valida chave
    const validation = await validateLicenseKey(licenseKey);
    
    if (!validation.valid) {
      showLicenseError(validation.error || 'Chave de licença inválida');
      return;
    }
    
    // Salva licença
    await chrome.storage.local.set({
      licenseKey: licenseKey,
      licenseValid: true,
      licenseExpires: validation.expires
    });
    
    // Mostra sucesso
    if (elements.licenseSuccessMessage) {
      elements.licenseSuccessMessage.style.display = 'flex';
    }
    
    // Notifica service worker
    chrome.runtime.sendMessage({ type: 'LICENSE_UPDATED' });
    
    // Atualiza UI após um breve delay
    setTimeout(async () => {
      await checkLicenseAndToggleUI();
      await loadUserInfo();
      
      // Limpa o formulário
      if (elements.licenseKeyInput) {
        elements.licenseKeyInput.value = '';
      }
      if (elements.licenseSuccessMessage) {
        elements.licenseSuccessMessage.style.display = 'none';
      }
    }, 1500);
    
  } catch (error) {
    console.error('Erro ao validar licença:', error);
    showLicenseError('Erro ao validar licença: ' + error.message);
  }
}

/**
 * Mostra mensagem de erro de licença
 */
function showLicenseError(message) {
  if (elements.licenseErrorMessage && elements.licenseErrorText) {
    elements.licenseErrorText.textContent = message;
    elements.licenseErrorMessage.style.display = 'flex';
  }
}

/**
 * Verifica se é primeiro uso e abre onboarding
 */
async function checkFirstUse() {
  const { onboardingCompleted } = await chrome.storage.local.get(['onboardingCompleted']);
  
  if (!onboardingCompleted) {
    // Abre onboarding em nova aba
    const url = chrome.runtime.getURL('onboarding/onboarding.html');
    await chrome.tabs.create({ url, active: true });
    
    // Fecha o popup
    window.close();
  }
}

/**
 * Carrega informações do usuário
 */
async function loadUserInfo() {
  try {
    const result = await chrome.storage.local.get(['userPlan', 'apiUsage', 'licenseValid', 'licenseExpires']);
    
    if (result.userPlan) {
      elements.planBadge.textContent = result.userPlan;
    }
    
    // Verifica status da licença
    const isLicenseValid = result.licenseValid || false;
    let licenseStatus = 'Não Licenciado';
    let licenseStatusColor = '#EF4444'; // Vermelho
    
    if (isLicenseValid) {
      // Verifica se expirou
      if (result.licenseExpires) {
        const expiresDate = new Date(result.licenseExpires);
        const now = new Date();
        
        if (expiresDate < now) {
          licenseStatus = 'Licença Expirada';
          licenseStatusColor = '#EF4444';
          elements.planBadge.textContent = 'Licença Expirada';
          elements.planBadge.style.background = 'rgba(239, 68, 68, 0.2)';
        } else {
          // Calcula dias restantes
          const daysLeft = Math.ceil((expiresDate - now) / (1000 * 60 * 60 * 24));
          if (daysLeft <= 30) {
            licenseStatus = `Licenciado (${daysLeft} dias)`;
            licenseStatusColor = '#F59E0B'; // Laranja - aviso
          } else {
            licenseStatus = 'Licenciado';
            licenseStatusColor = '#10B981'; // Verde
          }
          elements.planBadge.textContent = result.userPlan || 'Licenciado';
          elements.planBadge.style.background = '';
        }
      } else {
        licenseStatus = 'Licenciado';
        licenseStatusColor = '#10B981';
        elements.planBadge.textContent = result.userPlan || 'Licenciado';
        elements.planBadge.style.background = '';
      }
    } else {
      elements.planBadge.textContent = 'Licença Não Ativa';
      elements.planBadge.style.background = 'rgba(239, 68, 68, 0.2)';
    }
    
    // Atualiza display do status da licença
    if (elements.licenseStatusDisplay) {
      elements.licenseStatusDisplay.textContent = licenseStatus;
      elements.licenseStatusDisplay.style.color = licenseStatusColor;
      elements.licenseStatusDisplay.style.fontWeight = '600';
    }
    
    if (result.apiUsage) {
      const { used, limit } = result.apiUsage;
      if (elements.usage) {
        elements.usage.textContent = `${used || 0}/${limit || '-'} usos`;
      }
    }
  } catch (error) {
    console.error('Erro ao carregar informações do usuário:', error);
    if (elements.licenseStatusDisplay) {
      elements.licenseStatusDisplay.textContent = 'Erro ao verificar';
      elements.licenseStatusDisplay.style.color = '#EF4444';
    }
  }
}
