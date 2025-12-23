/**
 * LicitaIA - Professional Popup Window
 * Sistema de Análise de Editais
 */

// ============================================
// ESTADO GLOBAL
// ============================================

let currentEdital = null;
let currentAnalysis = null;
let currentView = 'upload';
let editaisData = [];
let filteredEditais = [];
let currentTheme = 'light';
let currentColor = null;
let selectedColor = null;

// Oportunidades state
let oportunidadesData = [];
let oportunidadesCurrentPage = 1;
let oportunidadesTotalPages = 0;
let oportunidadesFilters = null;
let oportunidadesTamanhoPagina = 50; // Tamanho padrão da página
let oportunidadesDebounceTimer = null;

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

// ============================================
// ELEMENTOS DOM
// ============================================

const elements = {
  // Sidebar
  sidebar: document.getElementById('sidebar'),
  sidebarToggle: document.getElementById('sidebar-toggle'),
  navItems: document.querySelectorAll('.nav-item'),
  
  // Views
  views: {
    dashboard: document.getElementById('dashboard-view'),
    upload: document.getElementById('upload-view'),
    list: document.getElementById('list-view'),
    autofill: document.getElementById('autofill-view'),
    prices: document.getElementById('prices-view'),
    config: document.getElementById('config-view'),
    oportunidades: document.getElementById('oportunidades-view')
  },
  
  // Top Bar
  pageTitle: document.getElementById('page-title'),
  themeToggle: document.getElementById('theme-toggle'),
  themeIcon: document.getElementById('theme-icon'),
  colorPickerBtn: document.getElementById('color-picker-btn'),
  colorPickerModal: document.getElementById('color-picker-modal'),
  colorPickerClose: document.getElementById('color-picker-close'),
  colorOptions: document.getElementById('color-options'),
  colorApply: document.getElementById('color-apply'),
  colorReset: document.getElementById('color-reset'),
  
  // Dashboard
  statTotal: document.getElementById('stat-total'),
  statPrazos: document.getElementById('stat-prazos'),
  statRiscos: document.getElementById('stat-riscos'),
  recentActivities: document.getElementById('recent-activities'),
  
  // Upload
  uploadArea: document.getElementById('upload-area'),
  uploadBtn: document.getElementById('upload-btn'),
  fileInput: document.getElementById('file-input'),
  resultsContainer: document.getElementById('results-container'),
  backToUpload: document.getElementById('back-to-upload'),
  
  // Results
  resumoText: document.getElementById('resumo-text'),
  documentosCard: document.getElementById('documentos-card'),
  documentosList: document.getElementById('documentos-list'),
  prazosCard: document.getElementById('prazos-card'),
  prazosList: document.getElementById('prazos-list'),
  alertasCard: document.getElementById('alertas-card'),
  alertasList: document.getElementById('alertas-list'),
  
  // Question
  questionContainer: document.getElementById('question-container'),
  questionInput: document.getElementById('question-input'),
  askBtn: document.getElementById('ask-btn'),
  answerBox: document.getElementById('answer-box'),
  answerContent: document.getElementById('answer-content'),
  
  // Editais List
  searchInput: document.getElementById('search-input'),
  filterModalidade: document.getElementById('filter-modalidade'),
  filterStatus: document.getElementById('filter-status'),
  sortBy: document.getElementById('sort-by'),
  refreshListBtn: document.getElementById('refresh-list-btn'),
  editaisGrid: document.getElementById('editais-grid'),
  
  // Status & Loading
  statusToast: document.getElementById('status-toast'),
  toastIcon: document.getElementById('toast-icon'),
  toastMessage: document.getElementById('toast-message'),
  loadingOverlay: document.getElementById('loading-overlay'),
  
  // User
  userName: document.getElementById('user-name'),
  userPlan: document.getElementById('user-plan'),
  
  // Oportunidades
  oportunidadesView: document.getElementById('oportunidades-view'),
  oportunidadesSearchForm: document.getElementById('oportunidades-search-form'),
  oportunidadesDataInicial: document.getElementById('oportunidades-data-inicial'),
  oportunidadesDataFinal: document.getElementById('oportunidades-data-final'),
  oportunidadesModalidade: document.getElementById('oportunidades-modalidade'),
  oportunidadesUf: document.getElementById('oportunidades-uf'),
  oportunidadesMunicipio: document.getElementById('oportunidades-municipio'),
  oportunidadesCnpj: document.getElementById('oportunidades-cnpj'),
  oportunidadesSearchBtn: document.getElementById('oportunidades-search-btn'),
  oportunidadesResetBtn: document.getElementById('oportunidades-reset-btn'),
  // Filtros Avançados (Drawer)
  filtersDrawer: document.getElementById('filters-drawer'),
  drawerOverlay: document.getElementById('drawer-overlay'),
  drawerClose: document.getElementById('drawer-close'),
  drawerClearBtn: document.getElementById('drawer-clear-btn'),
  drawerApplyBtn: document.getElementById('drawer-apply-btn'),
  advancedFiltersBtn: document.getElementById('oportunidades-advanced-filters-btn'),
  oportunidadesModoDisputa: document.getElementById('oportunidades-modo-disputa'),
  oportunidadesUnidadeAdministrativa: document.getElementById('oportunidades-unidade-administrativa'),
  oportunidadesIdUsuario: document.getElementById('oportunidades-id-usuario'),
  oportunidadesTamanhoPagina: document.getElementById('oportunidades-tamanho-pagina'),
  oportunidadesResetBtn: document.getElementById('oportunidades-reset-btn'),
  oportunidadesResults: document.getElementById('oportunidades-results'),
  oportunidadesGrid: document.getElementById('oportunidades-grid'),
  oportunidadesStats: document.getElementById('oportunidades-stats'),
  loadMoreBtn: document.getElementById('load-more-btn'),
  loadMoreContainer: document.getElementById('load-more-container'),
  emptyOportunidadesState: document.getElementById('empty-oportunidades-state'),
  loadingOportunidadesState: document.getElementById('loading-oportunidades-state'),
  errorOportunidadesState: document.getElementById('error-oportunidades-state'),
  errorOportunidadesMessage: document.getElementById('error-oportunidades-message'),
  retryOportunidadesBtn: document.getElementById('retry-oportunidades-btn')
};

// ============================================
// INICIALIZAÇÃO
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  initializeTheme();
  initializeColorPicker();
  initializeSidebar();
  initializeNavigation();
  initializeUpload();
  initializeFilters();
  initializeQuestions();
  loadUserInfo();
  
  // Verifica licença e mostra/esconde elementos apropriados
  checkLicenseAndToggleUI();
  
  // Listener para atualizações de licença
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === 'LICENSE_UPDATED') {
      checkLicenseAndToggleUI();
      loadUserInfo();
      loadLicenseStatus();
    }
  });
  
  // Detecta hash na URL
  const hash = window.location.hash.replace('#', '');
  if (hash) {
    setTimeout(() => switchView(hash), 100);
  }
  
});

// ============================================
// TEMA
// ============================================

async function initializeTheme() {
  try {
    const result = await chrome.storage.local.get(['theme', 'themeColor']);
    if (result.theme) {
      currentTheme = result.theme;
    } else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      currentTheme = prefersDark ? 'dark' : 'light';
    }
    applyTheme(currentTheme);
    
    // Aplica cor do tema se houver
    if (result.themeColor) {
      applyColorTheme(result.themeColor);
    }
  } catch (error) {
    // Erro silencioso ao carregar tema
  }
  
  elements.themeToggle.addEventListener('click', async () => {
    currentTheme = currentTheme === 'light' ? 'dark' : 'light';
    applyTheme(currentTheme);
    await chrome.storage.local.set({ theme: currentTheme });
  });
}

/**
 * Aplica esquema de cores ao documento
 */
function applyColorTheme(color) {
  if (!color) return;
  
  document.documentElement.style.setProperty('--primary-color', color.value);
  document.documentElement.style.setProperty('--primary-dark', color.dark);
  document.documentElement.style.setProperty('--primary-light', color.light);
  document.documentElement.style.setProperty('--primary-lighter', color.lighter);
  document.documentElement.style.setProperty('--primary', color.value);
  document.documentElement.style.setProperty('--primary-hover', color.dark);
}

// ============================================
// COLOR PICKER
// ============================================

function initializeColorPicker() {
  renderColorOptions();
  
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
    await chrome.storage.local.set({ themeColor: currentColor });
    closeColorPicker();
    showToast('✓', 'Cor do tema aplicada com sucesso!', 'success');
  }
}

/**
 * Redefine cor para o padrão
 */
async function resetColor() {
  currentColor = colorPalette[0]; // Azul padrão
  selectedColor = currentColor;
  applyColorTheme(currentColor);
  await chrome.storage.local.set({ themeColor: currentColor });
  renderColorOptions();
  renderColorPreviewGrid();
  showToast('✓', 'Cor do tema redefinida para o padrão', 'success');
}

// ============================================
// PERSONALIZATION CONFIG
// ============================================

/**
 * Renderiza grade de cores na página de configurações
 */
function renderColorPreviewGrid() {
  const colorPreviewGrid = document.getElementById('color-preview-grid');
  if (!colorPreviewGrid) return;
  
  colorPreviewGrid.innerHTML = '';
  
  colorPalette.forEach((color) => {
    const colorItem = document.createElement('div');
    colorItem.className = 'color-preview-item';
    colorItem.style.background = color.value;
    colorItem.title = color.name;
    
    // Marca a cor atual como ativa
    if (currentColor && currentColor.value === color.value) {
      colorItem.classList.add('active');
    }
    
    colorItem.addEventListener('click', async () => {
      // Remove seleção anterior
      document.querySelectorAll('.color-preview-item').forEach(item => {
        item.classList.remove('active');
      });
      
      // Adiciona seleção à cor clicada
      colorItem.classList.add('active');
      
      // Aplica cor
      currentColor = color;
      selectedColor = color;
      applyColorTheme(currentColor);
      await chrome.storage.local.set({ themeColor: currentColor });
      
      // Atualiza modal também se estiver aberto
      renderColorOptions();
      
      showToast('✓', `Cor do tema alterada para ${color.name}`, 'success');
    });
    
    colorPreviewGrid.appendChild(colorItem);
  });
}

/**
 * Configura botões de seleção de tema
 */
function setupThemeButtons() {
  const themeLightBtn = document.getElementById('theme-light-btn');
  const themeDarkBtn = document.getElementById('theme-dark-btn');
  const themeAutoBtn = document.getElementById('theme-auto-btn');
  
  // Atualiza estado visual dos botões
  function updateThemeButtons() {
    [themeLightBtn, themeDarkBtn, themeAutoBtn].forEach(btn => {
      if (btn) btn.classList.remove('active');
    });
    
    if (currentTheme === 'light' && themeLightBtn) {
      themeLightBtn.classList.add('active');
    } else if (currentTheme === 'dark' && themeDarkBtn) {
      themeDarkBtn.classList.add('active');
    } else if (themeAutoBtn) {
      themeAutoBtn.classList.add('active');
    }
  }
  
  // Event listeners
  if (themeLightBtn) {
    themeLightBtn.addEventListener('click', async () => {
      currentTheme = 'light';
      applyTheme(currentTheme);
      await chrome.storage.local.set({ theme: currentTheme });
      updateThemeButtons();
      showToast('☀️', 'Tema claro ativado', 'success');
    });
  }
  
  if (themeDarkBtn) {
    themeDarkBtn.addEventListener('click', async () => {
      currentTheme = 'dark';
      applyTheme(currentTheme);
      await chrome.storage.local.set({ theme: currentTheme });
      updateThemeButtons();
      showToast('🌙', 'Tema escuro ativado', 'success');
    });
  }
  
  if (themeAutoBtn) {
    themeAutoBtn.addEventListener('click', async () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      currentTheme = prefersDark ? 'dark' : 'light';
      applyTheme(currentTheme);
      await chrome.storage.local.remove('theme');
      updateThemeButtons();
      showToast('🔄', 'Tema automático ativado', 'success');
    });
  }
  
  // Estado inicial
  updateThemeButtons();
}

/**
 * Botão de restaurar personalização
 */
function setupResetPersonalization() {
  const resetBtn = document.getElementById('reset-personalization-btn');
  if (!resetBtn) return;
  
  resetBtn.addEventListener('click', async () => {
    // Restaura cor padrão
    currentColor = colorPalette[0];
    selectedColor = currentColor;
    applyColorTheme(currentColor);
    await chrome.storage.local.set({ themeColor: currentColor });
    
    // Restaura tema automático
    await chrome.storage.local.remove('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    currentTheme = prefersDark ? 'dark' : 'light';
    applyTheme(currentTheme);
    
    // Atualiza interface
    renderColorPreviewGrid();
    renderColorOptions();
    setupThemeButtons();
    
    showToast('✓', 'Personalização restaurada ao padrão', 'success');
  });
}

function applyTheme(theme) {
  if (theme === 'dark') {
    document.body.classList.add('dark');
    if (elements.themeIcon) {
      elements.themeIcon.textContent = 'light_mode';
    }
    if (elements.themeToggle) {
      elements.themeToggle.title = 'Alternar para tema claro';
    }
  } else {
    document.body.classList.remove('dark');
    if (elements.themeIcon) {
      elements.themeIcon.textContent = 'dark_mode';
    }
    if (elements.themeToggle) {
      elements.themeToggle.title = 'Alternar para tema escuro';
    }
  }
}

// ============================================
// SIDEBAR
// ============================================

function initializeSidebar() {
  // Sidebar sempre expandida - sem lógica de toggle
}

// ============================================
// NAVEGAÇÃO
// ============================================

function initializeNavigation() {
  if (elements.navItems && elements.navItems.length > 0) {
    elements.navItems.forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        const view = item.getAttribute('data-view');
        switchView(view);
      });
    });
  }
  
  // Back to upload button
  if (elements.backToUpload) {
    elements.backToUpload.addEventListener('click', () => {
      if (elements.resultsContainer) {
        elements.resultsContainer.style.display = 'none';
      }
      if (elements.uploadArea && elements.uploadArea.parentElement) {
        elements.uploadArea.parentElement.style.display = 'block';
      }
      currentEdital = null;
      currentAnalysis = null;
    });
  }
}

function switchView(viewName) {
  currentView = viewName;
  
  // Update nav items
  elements.navItems.forEach(item => {
    const itemView = item.getAttribute('data-view');
    if (itemView === viewName) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });
  
  // Update views
  Object.keys(elements.views).forEach(key => {
    if (key === viewName) {
      const view = elements.views[key];
      view.classList.add('active');
      view.style.display = 'block'; // Force display block
      view.style.visibility = 'visible';
      view.style.opacity = '1';
    } else {
      const view = elements.views[key];
      view.classList.remove('active');
      view.style.display = 'none';
    }
  });
  
  // Update page title
  const titles = {
    dashboard: 'Dashboard',
    upload: 'Novo Edital',
    list: 'Editais',
    autofill: 'Autopreenchimento',
    prices: 'Comparador de Preços',
    config: 'Configurações',
    oportunidades: 'Oportunidades'
  };
  elements.pageTitle.textContent = titles[viewName] || 'LicitaIA';
  
  // Load data if needed
  if (viewName === 'list') {
    loadEditaisList();
  } else if (viewName === 'dashboard') {
    loadDashboardStats();
  } else if (viewName === 'config') {
    loadConfigData();
  } else if (viewName === 'autofill') {
    loadAutofillData();
  } else if (viewName === 'prices') {
    initializePricesComparator();
  } else if (viewName === 'oportunidades') {
    initializeOportunidades();
  }
}

// ============================================
// UPLOAD & DRAG DROP
// ============================================

function initializeUpload() {
  if (!elements.uploadBtn || !elements.fileInput || !elements.uploadArea) return;
  
  // Click to upload
  elements.uploadBtn.addEventListener('click', () => {
    elements.fileInput.click();
  });
  
  elements.fileInput.addEventListener('change', handleFileUpload);
  
  // Drag and drop
  elements.uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    elements.uploadArea.classList.add('dragover');
  });
  
  elements.uploadArea.addEventListener('dragleave', () => {
    elements.uploadArea.classList.remove('dragover');
  });
  
  elements.uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    elements.uploadArea.classList.remove('dragover');
    
    const file = e.dataTransfer.files[0];
    if (file) {
      handleFile(file);
    }
  });
}

async function handleFileUpload(event) {
  const file = event.target.files[0];
  if (file) {
    await handleFile(file);
  }
  event.target.value = '';
}

async function handleFile(file) {
  // Validate file type
  const fileName = file.name.toLowerCase();
  const isPDF = fileName.endsWith('.pdf') || file.type === 'application/pdf';
  const isWord = fileName.endsWith('.docx') || fileName.endsWith('.doc') || 
                 file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
                 file.type === 'application/msword';
  
  if (!isPDF && !isWord) {
    showToast('error', 'Por favor, selecione um arquivo PDF ou Word');
    return;
  }
  
  showLoading(true);
  elements.uploadBtn.disabled = true;
  
  try {
    // Read file as base64
    const base64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64String = reader.result.split(',')[1];
        resolve(base64String);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    
    const fileType = isPDF ? 'PDF' : 'WORD';
    
    // Send to background for analysis
    const response = await chrome.runtime.sendMessage({
      type: 'ANALYZE_FILE',
      data: {
        file: base64,
        fileName: file.name,
        mimeType: file.type,
        tipo: fileType
      }
    });
    
    if (!response.success) {
      throw new Error(response.error || 'Erro ao analisar arquivo');
    }
    
    // Store current edital
    currentEdital = {
      content: response.data.texto || response.data.data?.texto || '',
      hash: response.data.hash || response.data.data?.hash || response.data.metadata?.hash || '',
      type: fileType,
      url: `file://${file.name}`,
      title: file.name
    };
    
    // Display results
    const responseData = response.data || response;
    if (responseData && (responseData.success || responseData.data)) {
      displayResults(responseData);
      elements.uploadArea.parentElement.style.display = 'none';
      elements.resultsContainer.style.display = 'block';
      showToast('success', 'Edital analisado com sucesso!');
    } else {
      throw new Error(response.error || 'Resposta inválida do servidor');
    }
    
  } catch (error) {
    showToast('error', `Erro: ${error.message}`);
  } finally {
    showLoading(false);
    elements.uploadBtn.disabled = false;
  }
}

// ============================================
// DISPLAY RESULTS
// ============================================

function displayResults(data) {
  if (!data || !data.data) {
    elements.resultsContainer.style.display = 'none';
    return;
  }
  
  const analysisData = data.data;
  currentAnalysis = analysisData;
  
  // Resumo executivo
  const resumoObj = analysisData.resumo || {};
  const resumoParts = [];
  
  if (resumoObj.objeto) resumoParts.push(`<strong>Objeto:</strong> ${resumoObj.objeto}`);
  if (resumoObj.modalidade) resumoParts.push(`<strong>Modalidade:</strong> ${resumoObj.modalidade}`);
  if (resumoObj.orgao_contratante) resumoParts.push(`<strong>Órgão:</strong> ${resumoObj.orgao_contratante}`);
  if (resumoObj.valor_estimado) resumoParts.push(`<strong>Valor:</strong> ${resumoObj.valor_estimado}`);
  
  elements.resumoText.innerHTML = resumoParts.length > 0 
    ? resumoParts.join('<br><br>') 
    : 'Resumo não disponível';
  
  // Documentos
  const documentos = analysisData.documentos_necessarios?.lista || [];
  if (documentos.length > 0) {
    elements.documentosCard.style.display = 'block';
    elements.documentosList.innerHTML = documentos.map(doc => {
      const docText = typeof doc === 'string' ? doc : doc.documento || doc.nome || 'Documento';
      return `<div class="result-item">${docText}</div>`;
    }).join('');
  } else {
    elements.documentosCard.style.display = 'none';
  }
  
  // Prazos
  const prazos = analysisData.prazos || {};
  const prazosList = prazos.lista_prazos || [];
  if (prazosList.length > 0) {
    elements.prazosCard.style.display = 'block';
    elements.prazosList.innerHTML = prazosList.map(prazo => {
      const descricao = prazo.descricao || prazo.evento || 'Prazo';
      const data = prazo.data || 'Data não especificada';
      const dias = prazo.dias_restantes !== undefined ? ` (${prazo.dias_restantes} dias)` : '';
      return `<div class="result-item"><strong>${descricao}:</strong> ${data}${dias}</div>`;
    }).join('');
  } else {
    elements.prazosCard.style.display = 'none';
  }
  
  // Alertas
  const alertas = analysisData.riscos?.lista_riscos || [];
  if (alertas.length > 0) {
    elements.alertasCard.style.display = 'block';
    elements.alertasList.innerHTML = alertas.map(alerta => {
      const risco = typeof alerta === 'string' ? alerta : alerta.risco || alerta.descricao || 'Alerta';
      return `<div class="result-item">${risco}</div>`;
    }).join('');
  } else {
    elements.alertasCard.style.display = 'none';
  }
}

// ============================================
// QUESTIONS
// ============================================

function initializeQuestions() {
  elements.askBtn.addEventListener('click', handleAskQuestion);
  
  elements.questionInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.ctrlKey) {
      handleAskQuestion();
    }
  });
}

async function handleAskQuestion() {
  const question = elements.questionInput.value.trim();
  
  if (!question) {
    showToast('error', 'Digite uma pergunta');
    return;
  }
  
  if (!currentEdital || !currentEdital.hash) {
    showToast('error', 'Nenhum edital analisado');
    return;
  }
  
  showLoading(true);
  elements.askBtn.disabled = true;
  
  try {
    const response = await chrome.runtime.sendMessage({
      type: 'ASK_QUESTION',
      data: {
        pergunta: question,
        hash: currentEdital.hash
      }
    });
    
    if (response.success && response.data?.resposta) {
      elements.answerContent.textContent = response.data.resposta;
      elements.answerBox.style.display = 'block';
    } else {
      throw new Error(response.error || 'Erro ao processar pergunta');
    }
    
  } catch (error) {
    showToast('error', `Erro: ${error.message}`);
  } finally {
    showLoading(false);
    elements.askBtn.disabled = false;
  }
}

// ============================================
// EDITAIS LIST
// ============================================

function initializeFilters() {
  if (elements.searchInput) {
    elements.searchInput.addEventListener('input', applyFilters);
  }
  if (elements.filterModalidade) {
    elements.filterModalidade.addEventListener('change', applyFilters);
  }
  if (elements.filterStatus) {
    elements.filterStatus.addEventListener('change', applyFilters);
  }
  if (elements.sortBy) {
    elements.sortBy.addEventListener('change', applyFilters);
  }
  if (elements.refreshListBtn) {
    elements.refreshListBtn.addEventListener('click', loadEditaisList);
  }
}

async function loadEditaisList() {
  if (!elements.editaisGrid) {
    return;
  }
  
  showLoading(true);
  elements.editaisGrid.innerHTML = '<div class="loading-state">Carregando editais...</div>';
  
  try {
    const response = await chrome.runtime.sendMessage({
      type: 'LIST_EDITAIS'
    });
    
    if (response && response.success && Array.isArray(response.data)) {
      editaisData = response.data;
      filteredEditais = [...editaisData];
      applyFilters();
    } else {
      elements.editaisGrid.innerHTML = '<div class="empty-state">Nenhum edital encontrado</div>';
    }
  } catch (error) {
    elements.editaisGrid.innerHTML = `<div class="empty-state">Erro ao carregar editais: ${error.message}</div>`;
  } finally {
    showLoading(false);
  }
}

function applyFilters() {
  const searchTerm = elements.searchInput ? elements.searchInput.value.toLowerCase() : '';
  const modalidadeFilter = elements.filterModalidade ? elements.filterModalidade.value : '';
  const statusFilter = elements.filterStatus ? elements.filterStatus.value : '';
  const sortBy = elements.sortBy ? elements.sortBy.value : 'data-desc';
  
  // Filter
  filteredEditais = editaisData.filter(edital => {
    const resposta = edital.resposta_json || {};
    const resumo = resposta.resumo || {};
    const prazos = resposta.prazos || {};
    
    const objeto = (resumo.objeto || '').toLowerCase();
    const modalidade = (resumo.modalidade || '').toLowerCase();
    
    // Search filter
    if (searchTerm && !objeto.includes(searchTerm)) {
      return false;
    }
    
    // Modalidade filter
    if (modalidadeFilter && !modalidade.includes(modalidadeFilter)) {
      return false;
    }
    
    // Status filter
    if (statusFilter === 'proximo') {
      const prazoProximo = prazos.prazo_mais_proximo || {};
      const diasRestantes = prazoProximo.dias_restantes;
      if (diasRestantes === undefined || diasRestantes > 7) {
        return false;
      }
    }
    
    return true;
  });
  
  // Sort
  filteredEditais.sort((a, b) => {
    switch (sortBy) {
      case 'data-desc':
        return new Date(b.created_at || 0) - new Date(a.created_at || 0);
      case 'data-asc':
        return new Date(a.created_at || 0) - new Date(b.created_at || 0);
      case 'prazo-asc':
        const prazosA = (a.resposta_json?.prazos?.prazo_mais_proximo?.dias_restantes) || 999;
        const prazosB = (b.resposta_json?.prazos?.prazo_mais_proximo?.dias_restantes) || 999;
        return prazosA - prazosB;
      case 'valor-desc':
        const valorA = parseFloat((a.resposta_json?.resumo?.valor_estimado || '0').replace(/[^\d,]/g, '').replace(',', '.')) || 0;
        const valorB = parseFloat((b.resposta_json?.resumo?.valor_estimado || '0').replace(/[^\d,]/g, '').replace(',', '.')) || 0;
        return valorB - valorA;
      case 'valor-asc':
        const valA = parseFloat((a.resposta_json?.resumo?.valor_estimado || '0').replace(/[^\d,]/g, '').replace(',', '.')) || 0;
        const valB = parseFloat((b.resposta_json?.resumo?.valor_estimado || '0').replace(/[^\d,]/g, '').replace(',', '.')) || 0;
        return valA - valB;
      default:
        return 0;
    }
  });
  
  renderEditaisList();
}

function renderEditaisList() {
  if (!elements.editaisGrid) {
    return;
  }
  
  if (filteredEditais.length === 0) {
    elements.editaisGrid.innerHTML = '<div class="empty-state">Nenhum edital encontrado</div>';
    return;
  }
  
  try {
    const cardsHTML = filteredEditais.map((edital, index) => {
      return createEditalCard(edital, index);
    }).join('');
    
    elements.editaisGrid.innerHTML = cardsHTML;
    
  } catch (error) {
    elements.editaisGrid.innerHTML = `<div class="empty-state">Erro ao renderizar: ${error.message}</div>`;
  }
  
  // Add event listeners após um pequeno delay para garantir que o DOM foi atualizado
  setTimeout(() => {
    const viewBtns = document.querySelectorAll('.view-edital-btn');
    viewBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const hash = btn.getAttribute('data-hash');
        viewEdital(hash);
      });
    });
  }, 200);
}

function createEditalCard(edital, index) {
  if (!edital) {
    return '<div class="empty-state">Erro: Edital inválido</div>';
  }
  
  const resposta = edital.resposta_json || {};
  const resumo = resposta.resumo || {};
  const prazos = resposta.prazos || {};
  const riscos = resposta.riscos || {};
  const documentos = resposta.documentos_necessarios?.lista || [];
  const listaPrazos = prazos.lista_prazos || [];
  const listaRiscos = riscos.lista_riscos || [];
  
  const objeto = resumo.objeto || resumo.resumo || edital.titulo || 'Edital sem título';
  const modalidade = resumo.modalidade || 'Não especificado';
  const orgao = resumo.orgao_contratante || resumo.orgao || 'Não especificado';
  const valor = resumo.valor_estimado || resumo.valor || 'Não especificado';
  const tipo = edital.tipo || 'PDF';
  const localEntrega = resumo.local_entrega || resumo.local || '';
  const numeroEdital = resumo.numero_edital || resumo.numero || '';
  const dataAbertura = resumo.data_abertura || resumo.data || '';
  
  const prazoProximo = prazos.prazo_mais_proximo || {};
  const diasRestantes = prazoProximo.dias_restantes;
  
  const totalRiscos = riscos.total_riscos || 0;
  const riscosAltos = riscos.riscos_altos || 0;
  
  const dataCriacao = edital.created_at ? new Date(edital.created_at).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }) : 'Data desconhecida';
  
  // Determine badge type
  let badgeClass = 'badge-primary';
  let badgeText = tipo;
  
  if (diasRestantes !== undefined && diasRestantes !== null) {
    if (diasRestantes < 3) {
      badgeClass = 'badge-danger';
      badgeText = `${diasRestantes} dias`;
    } else if (diasRestantes < 7) {
      badgeClass = 'badge-warning';
      badgeText = `${diasRestantes} dias`;
    } else {
      badgeClass = 'badge-success';
      badgeText = `${diasRestantes} dias`;
    }
  }
  
  return `
    <div class="edital-card" data-hash="${edital.hash}">
      <div class="edital-card-content">
        <div class="edital-icon material-icons">description</div>
        <div class="edital-header-content">
          <div class="edital-title-row">
            <h3 class="edital-title">${objeto}</h3>
            <span class="badge ${badgeClass}">${badgeText}</span>
          </div>
          <div class="edital-meta">
            <div class="meta-item">
              <span class="meta-label">Modalidade:</span>
              <span class="meta-value">${modalidade}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Valor:</span>
              <span class="meta-value">${valor}</span>
            </div>
            ${diasRestantes !== undefined && diasRestantes !== null ? `
            <div class="meta-item">
              <span class="meta-label">Prazo:</span>
              <span class="meta-value ${diasRestantes < 7 ? 'critical' : ''}">${prazoProximo.descricao || 'N/A'}</span>
            </div>
            ` : ''}
          </div>
        </div>
      </div>
      
      <div class="edital-actions">
        <button class="btn btn-primary btn-sm view-edital-btn" data-hash="${edital.hash}">
          <span class="material-icons">visibility</span> Ver Análise Completa
        </button>
      </div>
    </div>
  `;
}

async function viewEdital(hash) {
  const edital = editaisData.find(e => e.hash === hash);
  if (!edital) return;
  
  currentEdital = {
    hash: edital.hash,
    content: edital.texto_original || '',
    type: edital.tipo || 'PDF',
    title: edital.resposta_json?.resumo?.objeto || 'Edital'
  };
  
  currentAnalysis = edital.resposta_json;
  
  displayFullAnalysis(edital.resposta_json);
  switchView('upload');
  elements.uploadArea.parentElement.style.display = 'none';
  elements.resultsContainer.style.display = 'block';
}

function displayFullAnalysis(data) {
  if (!data) return;
  
  const resumo = data.resumo || {};
  const prazos = data.prazos || {};
  const riscos = data.riscos || {};
  const documentos = data.documentos || {};
  
  // Resumo Executivo
  let resumoHTML = '';
  if (resumo.objeto) resumoHTML += `<h3>${resumo.objeto}</h3>`;
  if (resumo.resumo) resumoHTML += `<p class="resumo-text">${resumo.resumo}</p>`;
  if (data.resposta_livre) resumoHTML += `<div class="resposta-livre"><strong>Análise Livre:</strong><p>${data.resposta_livre}</p></div>`;
  
  elements.resumoText.innerHTML = resumoHTML || 'Resumo não disponível';
  
  // Informações Gerais
  let infoHTML = '';
  if (resumo.orgao_contratante) infoHTML += `<div class="info-item"><strong>Órgão Contratante:</strong> ${resumo.orgao_contratante}</div>`;
  if (resumo.modalidade) infoHTML += `<div class="info-item"><strong>Modalidade:</strong> ${resumo.modalidade}</div>`;
  if (resumo.valor_estimado) infoHTML += `<div class="info-item"><strong>Valor Estimado:</strong> ${resumo.valor_estimado}</div>`;
  if (resumo.local_entrega) infoHTML += `<div class="info-item"><strong>Local de Entrega:</strong> ${resumo.local_entrega}</div>`;
  
  if (resumo.informacoes_chave && resumo.informacoes_chave.length > 0) {
    infoHTML += `<div class="info-item"><strong>Informações Chave:</strong><ul class="info-list">${resumo.informacoes_chave.map(info => `<li>${info}</li>`).join('')}</ul></div>`;
  }
  
  if (resumo.itens_licitados && resumo.itens_licitados.length > 0) {
    infoHTML += `<div class="info-item"><strong>Itens Licitados:</strong><div class="itens-grid">${resumo.itens_licitados.map(item => `
      <div class="item-card">
        <div class="item-header">${item.item || 'Item'}</div>
        <div class="item-details">
          <div><strong>Quantidade:</strong> ${item.quantidade || '-'} ${item.unidade || ''}</div>
          <div><strong>Valor Unitário:</strong> ${item.valor_unitario_estimado || '-'}</div>
          <div><strong>Valor Total:</strong> ${item.valor_total_item || '-'}</div>
          ${item.descricao ? `<div class="item-descricao">${item.descricao}</div>` : ''}
        </div>
      </div>
    `).join('')}</div></div>`;
  }
  
  // Prazos Completos
  const prazosArray = prazos.prazos || [];
  let prazosHTML = '';
  if (prazosArray.length > 0) {
    prazosHTML = `
      <div class="prazos-accordion">
        ${prazosArray.map((prazo, idx) => {
          const dataFormatada = prazo.data ? new Date(prazo.data).toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: prazo.horario ? '2-digit' : undefined,
            minute: prazo.horario ? '2-digit' : undefined
          }) : 'Data não especificada';
          const isCritical = prazo.critico || (prazo.dias_restantes !== undefined && prazo.dias_restantes < 7);
          return `
            <div class="prazo-item ${isCritical ? 'critical' : ''}">
              <div class="prazo-header">
                <div class="prazo-info">
                  <strong>${prazo.descricao || 'Prazo'}</strong>
                  <span class="prazo-tipo">${prazo.tipo || 'outros'}</span>
                </div>
                <span class="material-icons prazo-expand">expand_more</span>
              </div>
              <div class="prazo-details">
                <div><strong>Data:</strong> ${dataFormatada}</div>
                ${prazo.horario ? `<div><strong>Horário:</strong> ${prazo.horario}</div>` : ''}
                ${prazo.local ? `<div><strong>Local:</strong> ${prazo.local}</div>` : ''}
                ${prazo.dias_restantes !== undefined && prazo.dias_restantes !== null ? `<div><strong>Dias Restantes:</strong> ${prazo.dias_restantes}</div>` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }
  
  // Documentos Completos
  let documentosHTML = '';
  const docsProposta = documentos.documentos_proposta || [];
  const docsTecnicos = documentos.documentos_tecnicos || [];
  const docsHabilitacao = documentos.documentos_habilitacao || [];
  
  if (docsProposta.length > 0 || docsTecnicos.length > 0 || docsHabilitacao.length > 0) {
    documentosHTML = `
      <div class="documentos-accordion">
        ${docsProposta.length > 0 ? `
          <div class="documentos-category">
            <div class="category-header">
              <span class="material-icons">description</span>
              <strong>Documentos da Proposta (${docsProposta.length})</strong>
              <span class="material-icons category-expand">expand_more</span>
            </div>
            <div class="category-content">
              ${docsProposta.map(doc => `
                <div class="documento-detail">
                  <div class="doc-name">${doc.nome}</div>
                  ${doc.categoria ? `<div class="doc-category">Categoria: ${doc.categoria}</div>` : ''}
                  ${doc.requisitos ? `<div class="doc-requisitos">${doc.requisitos}</div>` : ''}
                  <span class="doc-badge ${doc.obrigatorio ? 'obrigatorio' : 'opcional'}">${doc.obrigatorio ? 'Obrigatório' : 'Opcional'}</span>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
        
        ${docsTecnicos.length > 0 ? `
          <div class="documentos-category">
            <div class="category-header">
              <span class="material-icons">science</span>
              <strong>Documentos Técnicos (${docsTecnicos.length})</strong>
              <span class="material-icons category-expand">expand_more</span>
            </div>
            <div class="category-content">
              ${docsTecnicos.map(doc => `
                <div class="documento-detail">
                  <div class="doc-name">${doc.nome}</div>
                  ${doc.categoria ? `<div class="doc-category">Categoria: ${doc.categoria}</div>` : ''}
                  ${doc.requisitos ? `<div class="doc-requisitos">${doc.requisitos}</div>` : ''}
                  <span class="doc-badge ${doc.obrigatorio ? 'obrigatorio' : 'opcional'}">${doc.obrigatorio ? 'Obrigatório' : 'Opcional'}</span>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
        
        ${docsHabilitacao.length > 0 ? `
          <div class="documentos-category">
            <div class="category-header">
              <span class="material-icons">verified</span>
              <strong>Documentos de Habilitação (${docsHabilitacao.length})</strong>
              <span class="material-icons category-expand">expand_more</span>
            </div>
            <div class="category-content">
              ${docsHabilitacao.map(doc => `
                <div class="documento-detail">
                  <div class="doc-name">${doc.nome}</div>
                  ${doc.categoria ? `<div class="doc-category">Categoria: ${doc.categoria}</div>` : ''}
                  ${doc.requisitos ? `<div class="doc-requisitos">${doc.requisitos}</div>` : ''}
                  <span class="doc-badge ${doc.obrigatorio ? 'obrigatorio' : 'opcional'}">${doc.obrigatorio ? 'Obrigatório' : 'Opcional'}</span>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }
  
  // Riscos Completos
  const riscosArray = riscos.riscos || [];
  const alertasGerais = riscos.alertas_gerais || [];
  let riscosHTML = '';
  
  if (riscosArray.length > 0) {
    riscosHTML = `
      <div class="riscos-accordion">
        ${riscosArray.map((risco, idx) => {
          const severidade = risco.severidade || risco.nivel || 'media';
          return `
            <div class="risco-detail ${severidade === 'alta' ? 'alto' : severidade === 'media' ? 'medio' : 'baixo'}">
              <div class="risco-header">
                <div class="risco-title-info">
                  <strong>${risco.titulo || risco.descricao || 'Risco'}</strong>
                  <span class="risco-severidade ${severidade}">${severidade.toUpperCase()}</span>
                </div>
                <span class="material-icons risco-expand">expand_more</span>
              </div>
              <div class="risco-content">
                ${risco.tipo ? `<div><strong>Tipo:</strong> ${risco.tipo}</div>` : ''}
                ${risco.impacto ? `<div><strong>Impacto:</strong> ${risco.impacto}</div>` : ''}
                ${risco.descricao ? `<div><strong>Descrição:</strong> ${risco.descricao}</div>` : ''}
                ${risco.mitigacao ? `<div><strong>Mitigação:</strong> ${risco.mitigacao}</div>` : ''}
                ${risco.referencia_edital ? `<div><strong>Referência:</strong> <code>${risco.referencia_edital}</code></div>` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }
  
  // Atualiza os elementos
  if (infoHTML) {
    elements.resumoText.innerHTML += `<div class="info-section">${infoHTML}</div>`;
  }
  
  if (prazosHTML && elements.prazosCard && elements.prazosList) {
    elements.prazosCard.style.display = 'block';
    elements.prazosList.innerHTML = prazosHTML;
  }
  
  if (documentosHTML && elements.documentosCard && elements.documentosList) {
    elements.documentosCard.style.display = 'block';
    elements.documentosList.innerHTML = documentosHTML;
  }
  
  if ((riscosHTML || alertasGerais.length > 0) && elements.alertasCard && elements.alertasList) {
    elements.alertasCard.style.display = 'block';
    let alertasHTML = riscosHTML || '';
    if (alertasGerais.length > 0) {
      alertasHTML += `<div class="alertas-gerais"><h4>Alertas Gerais</h4><ul>${alertasGerais.map(alerta => `<li>${alerta}</li>`).join('')}</ul></div>`;
    }
    elements.alertasList.innerHTML = alertasHTML;
  }
  
  // Setup accordions após um delay para garantir que o DOM foi atualizado
  setTimeout(() => {
    setupAccordions();
  }, 100);
}

function setupAccordions() {
  // Accordion para prazos
  document.querySelectorAll('.prazo-header').forEach(header => {
    // Remove listeners anteriores se houver
    const newHeader = header.cloneNode(true);
    header.parentNode.replaceChild(newHeader, header);
    
    newHeader.addEventListener('click', () => {
      const item = newHeader.closest('.prazo-item');
      const details = item.querySelector('.prazo-details');
      const expandIcon = newHeader.querySelector('.prazo-expand');
      
      if (details.classList.contains('active')) {
        details.classList.remove('active');
        expandIcon.style.transform = 'rotate(0deg)';
      } else {
        details.classList.add('active');
        expandIcon.style.transform = 'rotate(180deg)';
      }
    });
  });
  
  // Accordion para categorias de documentos
  document.querySelectorAll('.category-header').forEach(header => {
    const newHeader = header.cloneNode(true);
    header.parentNode.replaceChild(newHeader, header);
    
    newHeader.addEventListener('click', () => {
      const category = newHeader.closest('.documentos-category');
      const content = category.querySelector('.category-content');
      const expandIcon = newHeader.querySelector('.category-expand');
      
      if (content.classList.contains('active')) {
        content.classList.remove('active');
        expandIcon.style.transform = 'rotate(0deg)';
      } else {
        content.classList.add('active');
        expandIcon.style.transform = 'rotate(180deg)';
      }
    });
  });
  
  // Accordion para riscos
  document.querySelectorAll('.risco-header').forEach(header => {
    const newHeader = header.cloneNode(true);
    header.parentNode.replaceChild(newHeader, header);
    
    newHeader.addEventListener('click', () => {
      const risco = newHeader.closest('.risco-detail');
      const content = risco.querySelector('.risco-content');
      const expandIcon = newHeader.querySelector('.risco-expand');
      
      if (content.classList.contains('active')) {
        content.classList.remove('active');
        expandIcon.style.transform = 'rotate(0deg)';
      } else {
        content.classList.add('active');
        expandIcon.style.transform = 'rotate(180deg)';
      }
    });
  });
}

// ============================================
// DASHBOARD
// ============================================

async function loadDashboardStats() {
  try {
    const response = await chrome.runtime.sendMessage({
      type: 'LIST_EDITAIS'
    });
    
    if (response.success && Array.isArray(response.data)) {
      const editais = response.data;
      elements.statTotal.textContent = editais.length;
      
      // Count prazos próximos (< 7 dias)
      const prazosProximos = editais.filter(e => {
        const prazoProximo = e.resposta_json?.prazos?.prazo_mais_proximo;
        return prazoProximo && prazoProximo.dias_restantes !== undefined && prazoProximo.dias_restantes < 7;
      });
      elements.statPrazos.textContent = prazosProximos.length;
      
      // Count riscos altos
      const riscosAltos = editais.reduce((acc, e) => {
        return acc + (e.resposta_json?.riscos?.riscos_altos || 0);
      }, 0);
      elements.statRiscos.textContent = riscosAltos;
      
      // Recent activities
      const recent = editais.slice(0, 5);
      if (recent.length > 0) {
        elements.recentActivities.innerHTML = recent.map(e => {
          const objeto = e.resposta_json?.resumo?.objeto || 'Edital';
          const data = new Date(e.created_at).toLocaleDateString('pt-BR');
          return `<div style="padding: 12px; border-bottom: 1px solid var(--sidebar-border);">
            <strong>${objeto}</strong><br>
            <small style="color: var(--text-tertiary);">Analisado em ${data}</small>
          </div>`;
        }).join('');
      }
    }
  } catch (error) {
    // Erro silencioso ao carregar stats
  }
}

// ============================================
// USER INFO
// ============================================

async function loadUserInfo() {
  try {
    const result = await chrome.storage.local.get(['userName', 'licenseValid', 'licenseExpires', 'companyData']);
    
    if (result.companyData && result.companyData.razaoSocial) {
      elements.userName.textContent = result.companyData.razaoSocial;
    } else {
      elements.userName.textContent = 'Usuário';
    }
    
    if (result.licenseValid) {
      elements.userPlan.textContent = 'Licenciado';
    } else {
      elements.userPlan.textContent = 'Freemium';
    }
  } catch (error) {
    // Erro silencioso ao carregar informações do usuário
  }
}

// ============================================
// UTILITIES
// ============================================

function showLoading(show) {
  elements.loadingOverlay.style.display = show ? 'flex' : 'none';
}

function showToast(type, message) {
  if (!elements.statusToast || !elements.toastIcon || !elements.toastMessage) return;
  
  const icons = {
    success: 'check_circle',
    error: 'error',
    info: 'info',
    warning: 'warning'
  };
  
  elements.toastIcon.textContent = icons[type] || icons.info;
  elements.toastIcon.className = 'toast-icon material-icons';
  elements.toastMessage.textContent = message;
  elements.statusToast.classList.add('show');
  
  setTimeout(() => {
    elements.statusToast.classList.remove('show');
  }, 3000);
}

// ============================================
// CONFIG VIEW
// ============================================

function loadConfigData() {
  // License form
  const licenseForm = document.getElementById('license-form');
  if (licenseForm) {
    licenseForm.addEventListener('submit', handleLicenseSave);
  }
  
  // Load license status
  loadLicenseStatus();
  
  // Renderiza personalização
  renderColorPreviewGrid();
  setupThemeButtons();
  setupResetPersonalization();
}

// ============================================
// PRICES COMPARATOR VIEW
// ============================================

function initializePricesComparator() {
  if (!elements.pricesSearchForm) return;
  
  elements.pricesSearchForm.addEventListener('submit', handlePricesSearch);
}

async function handlePricesSearch(e) {
  e.preventDefault();
  
  const description = elements.priceItemDescription.value.trim();
  if (!description) {
    showToast('error', 'Digite a descrição do item para buscar');
    return;
  }
  
  const filters = {
    descricao: description,
    unidade: elements.priceUnidade.value,
    regiao: elements.priceRegiao.value,
    periodo: parseInt(elements.pricePeriodo.value)
  };
  
  showLoading(true);
  elements.searchPricesBtn.disabled = true;
  
  try {
    const response = await chrome.runtime.sendMessage({
      type: 'SEARCH_PRICES',
      data: filters
    });
    
    if (response.success && response.data) {
      displayPricesResults(response.data);
    } else {
      throw new Error(response.error || 'Erro ao buscar preços');
    }
  } catch (error) {
    showToast('error', `Erro: ${error.message}`);
    elements.emptyPricesState.style.display = 'block';
    elements.pricesResults.style.display = 'none';
  } finally {
    showLoading(false);
    elements.searchPricesBtn.disabled = false;
  }
}

function displayPricesResults(data) {
  if (!data || !data.resultados || data.resultados.length === 0) {
    elements.emptyPricesState.style.display = 'block';
    elements.pricesResults.style.display = 'none';
    showToast('info', 'Nenhum resultado encontrado');
    return;
  }
  
  elements.emptyPricesState.style.display = 'none';
  elements.pricesResults.style.display = 'block';
  
  const resultados = data.resultados;
  const total = resultados.length;
  
  // Estatísticas
  const valores = resultados.map(r => parseFloat(r.valor_unitario || 0)).filter(v => v > 0);
  const valorMedio = valores.length > 0 ? valores.reduce((a, b) => a + b, 0) / valores.length : 0;
  const valorMinimo = valores.length > 0 ? Math.min(...valores) : 0;
  const valorMaximo = valores.length > 0 ? Math.max(...valores) : 0;
  
  // Atualiza estatísticas resumidas
  elements.resultsStats.innerHTML = `
    <div class="stat-badge">
      <span class="stat-label">Total de Resultados:</span>
      <span class="stat-value">${total}</span>
    </div>
  `;
  
  elements.priceStatsGrid.innerHTML = `
    <div class="price-stat-card">
      <div class="stat-icon material-icons">trending_up</div>
      <div class="stat-content">
        <div class="stat-label">Valor Médio</div>
        <div class="stat-value">R$ ${valorMedio.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
      </div>
    </div>
    <div class="price-stat-card">
      <div class="stat-icon material-icons">arrow_downward</div>
      <div class="stat-content">
        <div class="stat-label">Menor Preço</div>
        <div class="stat-value">R$ ${valorMinimo.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
      </div>
    </div>
    <div class="price-stat-card">
      <div class="stat-icon material-icons">arrow_upward</div>
      <div class="stat-content">
        <div class="stat-label">Maior Preço</div>
        <div class="stat-value">R$ ${valorMaximo.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
      </div>
    </div>
    <div class="price-stat-card">
      <div class="stat-icon material-icons">calculate</div>
      <div class="stat-content">
        <div class="stat-label">Amplitude</div>
        <div class="stat-value">R$ ${(valorMaximo - valorMinimo).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
      </div>
    </div>
  `;
  
  // Preenche tabela
  elements.pricesTableBody.innerHTML = resultados.map(item => {
    const dataHomologacao = item.data_homologacao 
      ? new Date(item.data_homologacao).toLocaleDateString('pt-BR')
      : '-';
    
    const valorUnitario = parseFloat(item.valor_unitario || 0);
    const quantidade = parseFloat(item.quantidade || 0);
    const valorTotal = valorUnitario * quantidade;
    
    return `
      <tr>
        <td class="item-desc">${item.descricao || item.item || '-'}</td>
        <td>${item.unidade || '-'}</td>
        <td class="price-value">R$ ${valorUnitario.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td>${quantidade.toLocaleString('pt-BR')}</td>
        <td class="price-total">R$ ${valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="orgao-name">${item.orgao || '-'}</td>
        <td>${dataHomologacao}</td>
        <td>${item.regiao || '-'}</td>
      </tr>
    `;
  }).join('');
  
  // Ordena por valor unitário (menor para maior)
  const rows = Array.from(elements.pricesTableBody.querySelectorAll('tr'));
  rows.sort((a, b) => {
    const valA = parseFloat(a.querySelector('.price-value')?.textContent.replace(/[^\d,]/g, '').replace(',', '.') || 0);
    const valB = parseFloat(b.querySelector('.price-value')?.textContent.replace(/[^\d,]/g, '').replace(',', '.') || 0);
    return valA - valB;
  });
  
  rows.forEach(row => elements.pricesTableBody.appendChild(row));
}

// ============================================
// AUTOFILL VIEW
// ============================================

function loadAutofillData() {
  // Company form
  const companyForm = document.getElementById('company-form-autofill');
  if (companyForm) {
    companyForm.addEventListener('submit', handleCompanySaveAutofill);
  }
  
  // Load company data
  loadCompanyDataAutofill();
  
  // Setup formatters
  setupFormatters();
}

async function loadCompanyDataAutofill() {
  try {
    const result = await chrome.storage.local.get(['companyData']);
    
    if (result.companyData) {
      const data = result.companyData;
      
      // Fill form fields
      const fields = {
        'cnpj-autofill': data.cnpj,
        'razao-social-autofill': data.razaoSocial,
        'nome-fantasia-autofill': data.nomeFantasia,
        'logradouro-autofill': data.logradouro,
        'numero-autofill': data.numero,
        'complemento-autofill': data.complemento,
        'bairro-autofill': data.bairro,
        'cidade-autofill': data.cidade,
        'uf-autofill': data.uf,
        'cep-autofill': data.cep,
        'responsavel-nome-autofill': data.responsavelNome,
        'responsavel-cpf-autofill': data.responsavelCpf,
        'responsavel-cargo-autofill': data.responsavelCargo,
        'email-autofill': data.email,
        'telefone-autofill': data.telefone
      };
      
      Object.keys(fields).forEach(id => {
        const el = document.getElementById(id);
        if (el && fields[id]) {
          el.value = fields[id];
        }
      });
    }
  } catch (error) {
    // Erro silencioso ao carregar dados da empresa
  }
}

async function handleCompanySaveAutofill(e) {
  e.preventDefault();
  
  const successMsg = document.getElementById('company-success-message-autofill');
  
  const companyData = {
    cnpj: document.getElementById('cnpj-autofill')?.value || '',
    razaoSocial: document.getElementById('razao-social-autofill')?.value || '',
    nomeFantasia: document.getElementById('nome-fantasia-autofill')?.value || '',
    logradouro: document.getElementById('logradouro-autofill')?.value || '',
    numero: document.getElementById('numero-autofill')?.value || '',
    complemento: document.getElementById('complemento-autofill')?.value || '',
    bairro: document.getElementById('bairro-autofill')?.value || '',
    cidade: document.getElementById('cidade-autofill')?.value || '',
    uf: document.getElementById('uf-autofill')?.value || '',
    cep: document.getElementById('cep-autofill')?.value || '',
    responsavelNome: document.getElementById('responsavel-nome-autofill')?.value || '',
    responsavelCpf: document.getElementById('responsavel-cpf-autofill')?.value || '',
    responsavelCargo: document.getElementById('responsavel-cargo-autofill')?.value || '',
    email: document.getElementById('email-autofill')?.value || '',
    telefone: document.getElementById('telefone-autofill')?.value || ''
  };
  
  try {
    await chrome.storage.local.set({ companyData });
    showMessage(successMsg, 'Dados salvos com sucesso!');
    loadUserInfo(); // Update sidebar user info
    showToast('success', 'Dados da empresa salvos');
  } catch (error) {
    showToast('error', 'Erro ao salvar dados');
  }
}

function setupFormatters() {
  // CNPJ formatter
  const cnpjInput = document.getElementById('cnpj-autofill');
  if (cnpjInput) {
    cnpjInput.addEventListener('input', (e) => {
      let value = e.target.value.replace(/\D/g, '');
      if (value.length <= 14) {
        value = value.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2}).*/, '$1.$2.$3/$4-$5');
        e.target.value = value;
      }
    });
  }
  
  // CPF formatter
  const cpfInput = document.getElementById('responsavel-cpf-autofill');
  if (cpfInput) {
    cpfInput.addEventListener('input', (e) => {
      let value = e.target.value.replace(/\D/g, '');
      if (value.length <= 11) {
        value = value.replace(/^(\d{3})(\d{3})(\d{3})(\d{2}).*/, '$1.$2.$3-$4');
        e.target.value = value;
      }
    });
  }
  
  // CEP formatter
  const cepInput = document.getElementById('cep-autofill');
  if (cepInput) {
    cepInput.addEventListener('input', (e) => {
      let value = e.target.value.replace(/\D/g, '');
      if (value.length <= 8) {
        value = value.replace(/^(\d{5})(\d{3}).*/, '$1-$2');
        e.target.value = value;
      }
    });
  }
  
  // Phone formatter
  const phoneInput = document.getElementById('telefone-autofill');
  if (phoneInput) {
    phoneInput.addEventListener('input', (e) => {
      let value = e.target.value.replace(/\D/g, '');
      if (value.length <= 11) {
        value = value.replace(/^(\d{2})(\d{5})(\d{4}).*/, '($1) $2-$3');
        if (value.length < 14) {
          value = value.replace(/^(\d{2})(\d{4})(\d{4}).*/, '($1) $2-$3');
        }
        e.target.value = value;
      }
    });
  }
}

async function loadLicenseStatus() {
  try {
    const result = await chrome.storage.local.get(['licenseValid', 'licenseExpires']);
    
    const statusEl = document.getElementById('license-status-config');
    const expiresEl = document.getElementById('license-expires-config');
    const licenseFormCard = document.getElementById('license-form-card');
    
    // Verifica se a licença está ativa e não expirada
    let isLicenseActive = false;
    if (result.licenseValid) {
      if (result.licenseExpires) {
        const expiresDate = new Date(result.licenseExpires);
        isLicenseActive = expiresDate >= new Date();
      } else {
        isLicenseActive = true;
      }
    }
    
    // Oculta o formulário se a licença estiver ativa
    if (licenseFormCard) {
      licenseFormCard.style.display = isLicenseActive ? 'none' : 'block';
    }
    
    if (statusEl) {
      if (isLicenseActive) {
        statusEl.textContent = 'Ativa';
        statusEl.style.color = 'var(--success)';
      } else {
        statusEl.textContent = 'Inativa';
        statusEl.style.color = 'var(--danger)';
      }
    }
    
    if (expiresEl && result.licenseExpires) {
      const expiryDate = new Date(result.licenseExpires);
      expiresEl.textContent = expiryDate.toLocaleDateString('pt-BR');
    }

    // Atualiza UI principal se necessário
    await checkLicenseAndToggleUI();
  } catch (error) {
    // Erro silencioso ao carregar status da licença
  }
}

async function handleLicenseSave(e) {
  e.preventDefault();
  
  const licenseKey = document.getElementById('license-key').value.trim();
  const successMsg = document.getElementById('license-success-message');
  const errorMsg = document.getElementById('license-error-message');
  
  if (!licenseKey) {
    showMessage(errorMsg, 'Digite uma chave de licença');
    return;
  }
  
  // Simple validation (starts with LICITAIA- or LICITAAI-)
  const upperKey = licenseKey.toUpperCase();
  if (upperKey.startsWith('LICITAIA-') || upperKey.startsWith('LICITAAI-')) {
    try {
      const expiryDate = new Date();
      expiryDate.setFullYear(expiryDate.getFullYear() + 1);
      
      await chrome.storage.local.set({
        licenseKey: licenseKey,
        licenseValid: true,
        licenseExpires: expiryDate.toISOString()
      });
      
      showMessage(successMsg, 'Licença ativada com sucesso!');
      loadLicenseStatus();
      loadUserInfo(); // Update sidebar user info
      
      // Notify background script
      chrome.runtime.sendMessage({ type: 'LICENSE_UPDATED' });
    } catch (error) {
      showMessage(errorMsg, 'Erro ao salvar licença');
    }
  } else {
    showMessage(errorMsg, 'Chave de licença inválida');
  }
}


function showMessage(element, text) {
  if (!element) return;
  
  element.textContent = text;
  element.classList.add('show');
  
  setTimeout(() => {
    element.classList.remove('show');
  }, 3000);
}

// ============================================
// VERIFICAÇÃO DE LICENÇA
// ============================================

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

    // Se não tiver licença ativa, fecha a aba
    if (!isLicenseActive) {
      // Tenta fechar a aba atual
      try {
        const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tabs.length > 0) {
          await chrome.tabs.remove(tabs[0].id);
        }
      } catch (error) {
        // Se não conseguir fechar via API, tenta window.close()
        window.close();
      }
      return;
    }

    const sidebar = document.getElementById('sidebar');
    const mainContent = document.querySelector('.main-content');

    // Mostra elementos apenas se tiver licença
    if (sidebar) {
      sidebar.style.display = 'flex';
    }
    
    if (mainContent) {
      mainContent.style.display = 'flex';
    }
  } catch (error) {
    console.error('Erro ao verificar licença:', error);
    // Em caso de erro, fecha a aba
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tabs.length > 0) {
        await chrome.tabs.remove(tabs[0].id);
      }
    } catch (err) {
      window.close();
    }
  }
}

// ============================================
// OPORTUNIDADES PNCP
// ============================================

/**
 * Cria instância do serviço PNCP diretamente (fallback se script não carregar)
 * @returns {Object} Instância do serviço
 */
function createPNCPServiceDirectly() {
  // Se a classe estiver disponível, usar
  if (typeof PNCPService !== 'undefined') {
    return new PNCPService();
  }
  
  // Caso contrário, criar uma implementação mínima inline
  
  // Implementação mínima inline do PNCPService
  class InlinePNCPService {
    constructor() {
      this.baseURL = 'https://pncp.gov.br/api/consulta';
      this.timeout = 30000;
    }
    
    _formatDate(date) {
      if (!date) return null;
      const d = new Date(date);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}${month}${day}`;
    }
    
    _buildURL(endpoint, params) {
      const url = new URL(`${this.baseURL}${endpoint}`);
      Object.keys(params).forEach(key => {
        if (params[key] !== null && params[key] !== undefined && params[key] !== '') {
          url.searchParams.append(key, params[key]);
        }
      });
      return url.toString();
    }
    
    _buildQueryParams(filters, page = 1, tamanhoPagina = 50) {
      const params = {};
      
      // Parâmetros obrigatórios
      if (filters.dataInicial) {
        params.dataInicial = this._formatDate(filters.dataInicial);
      }
      if (filters.dataFinal) {
        params.dataFinal = this._formatDate(filters.dataFinal);
      }
      if (filters.codigoModalidadeContratacao) {
        params.codigoModalidadeContratacao = filters.codigoModalidadeContratacao;
      }
      params.pagina = page;
      params.tamanhoPagina = Math.min(tamanhoPagina || 50, 500);
      
      // Filtros opcionais - Modo de disputa
      if (filters.codigoModoDisputa) {
        params.codigoModoDisputa = filters.codigoModoDisputa;
      }
      
      // Filtros opcionais - Localização geográfica
      if (filters.uf) {
        params.uf = filters.uf;
      }
      if (filters.codigoMunicipioIbge) {
        params.codigoMunicipioIbge = String(filters.codigoMunicipioIbge);
      }
      
      // Filtros opcionais - Órgão / Unidade administrativa
      if (filters.cnpj) {
        params.cnpj = String(filters.cnpj).replace(/\D/g, '');
      }
      if (filters.codigoUnidadeAdministrativa) {
        params.codigoUnidadeAdministrativa = String(filters.codigoUnidadeAdministrativa);
      }
      
      // Filtros opcionais - Sistema publicador
      if (filters.idUsuario) {
        params.idUsuario = filters.idUsuario;
      }
      
      // Remover parâmetros undefined, null ou vazios
      Object.keys(params).forEach(key => {
        if (params[key] === null || params[key] === undefined || params[key] === '') {
          delete params[key];
        }
      });
      
      return params;
    }
    
    async searchContratacoes(filters, page = 1, tamanhoPagina = 50) {
      if (!filters.dataInicial || !filters.dataFinal || !filters.codigoModalidadeContratacao) {
        throw new Error('Parâmetros obrigatórios: dataInicial, dataFinal, codigoModalidadeContratacao');
      }
      
      // Montar parâmetros usando função centralizada
      const params = this._buildQueryParams(filters, page, tamanhoPagina);
      
      const url = this._buildURL('/v1/contratacoes/publicacao', params);
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);
      
      try {
        const response = await fetch(url, {
          method: 'GET',
          headers: { 'Accept': 'application/json' },
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        
        // API retorna 'data', não 'dados'
        return {
          totalRegistros: data.totalRegistros || 0,
          totalPaginas: data.totalPaginas || 0,
          numeroPagina: data.numeroPagina || page,
          paginasRestantes: data.paginasRestantes || 0,
          data: data.data || data.dados || [] // Suporta ambos os formatos
        };
      } catch (error) {
        clearTimeout(timeoutId);
        throw error;
      }
    }
  }
  
  return new InlinePNCPService();
}

/**
 * Obtém instância do serviço PNCP
 * @returns {Object|null} Instância do serviço ou null
 */
function getPNCPService() {
  // Tentar diferentes formas de acessar o serviço (ordem de prioridade)
  
  // 1. Tentar window.pncpService (mais confiável em contexto de extensão)
  if (typeof window !== 'undefined') {
    if (window.pncpService) {
      return window.pncpService;
    }
  }
  
  // 2. Tentar globalThis.pncpService
  if (typeof globalThis !== 'undefined') {
    if (globalThis.pncpService) {
      return globalThis.pncpService;
    }
  }
  
  // 3. Tentar variável global pncpService (pode não estar disponível em strict mode)
  try {
    if (typeof pncpService !== 'undefined' && pncpService) {
      return pncpService;
    }
  } catch (e) {
    // Variável não definida no escopo, continuar
  }
  
  // 4. Tentar acessar via self (para web workers e alguns contextos)
  if (typeof self !== 'undefined' && self.pncpService) {
    return self.pncpService;
  }
  
  return null;
}

/**
 * Inicializa a funcionalidade de oportunidades
 */
function initializeOportunidades() {
  if (!elements.oportunidadesView) return;
  
  // Configurar data padrão (últimos 30 dias)
  const hoje = new Date();
  const trintaDiasAtras = new Date();
  trintaDiasAtras.setDate(hoje.getDate() - 30);
  
  if (elements.oportunidadesDataInicial) {
    elements.oportunidadesDataInicial.value = trintaDiasAtras.toISOString().split('T')[0];
  }
  if (elements.oportunidadesDataFinal) {
    elements.oportunidadesDataFinal.value = hoje.toISOString().split('T')[0];
  }
  
  // Event listeners
  if (elements.oportunidadesSearchForm) {
    elements.oportunidadesSearchForm.addEventListener('submit', handleOportunidadesSearch);
  }
  
  if (elements.oportunidadesResetBtn) {
    elements.oportunidadesResetBtn.addEventListener('click', resetOportunidadesFilters);
  }
  
  if (elements.loadMoreBtn) {
    elements.loadMoreBtn.addEventListener('click', handleLoadMore);
  }
  
  if (elements.retryOportunidadesBtn) {
    elements.retryOportunidadesBtn.addEventListener('click', () => {
      if (oportunidadesFilters) {
        loadOportunidades(oportunidadesFilters, 1, false, oportunidadesTamanhoPagina);
      }
    });
  }
  
  // Debounce nos inputs de data
  if (elements.oportunidadesDataInicial) {
    elements.oportunidadesDataInicial.addEventListener('change', debounceOportunidadesInput);
  }
  if (elements.oportunidadesDataFinal) {
    elements.oportunidadesDataFinal.addEventListener('change', debounceOportunidadesInput);
  }
  
  // Formatação de CNPJ
  if (elements.oportunidadesCnpj) {
    elements.oportunidadesCnpj.addEventListener('input', formatCNPJ);
  }
  
  // Carregar municípios quando UF mudar
  if (elements.oportunidadesUf) {
    elements.oportunidadesUf.addEventListener('change', handleUfChange);
  }
  
  // Drawer de filtros avançados
  if (elements.advancedFiltersBtn) {
    elements.advancedFiltersBtn.addEventListener('click', openFiltersDrawer);
  }
  if (elements.drawerClose) {
    elements.drawerClose.addEventListener('click', closeFiltersDrawer);
  }
  if (elements.drawerOverlay) {
    elements.drawerOverlay.addEventListener('click', closeFiltersDrawer);
  }
  if (elements.drawerApplyBtn) {
    elements.drawerApplyBtn.addEventListener('click', () => {
      // Aplicar filtros e buscar
      if (elements.oportunidadesSearchForm) {
        elements.oportunidadesSearchForm.dispatchEvent(new Event('submit', { cancelable: true }));
      }
    });
  }
  if (elements.drawerClearBtn) {
    elements.drawerClearBtn.addEventListener('click', clearAdvancedFilters);
  }
  
  // Resetar estado inicial
  resetOportunidadesState();
}

/**
 * Abre o drawer de filtros avançados
 */
function openFiltersDrawer() {
  if (elements.filtersDrawer) {
    elements.filtersDrawer.classList.add('active');
    if (document.body) {
      document.body.style.overflow = 'hidden';
    }
  }
}

/**
 * Fecha o drawer de filtros avançados
 */
function closeFiltersDrawer() {
  if (elements.filtersDrawer) {
    elements.filtersDrawer.classList.remove('active');
    if (document.body) {
      document.body.style.overflow = '';
    }
  }
}

/**
 * Limpa apenas os filtros avançados
 */
function clearAdvancedFilters() {
  if (elements.oportunidadesModoDisputa) {
    elements.oportunidadesModoDisputa.value = '';
  }
  if (elements.oportunidadesUnidadeAdministrativa) {
    elements.oportunidadesUnidadeAdministrativa.value = '';
  }
  if (elements.oportunidadesIdUsuario) {
    elements.oportunidadesIdUsuario.value = '';
  }
  if (elements.oportunidadesTamanhoPagina) {
    elements.oportunidadesTamanhoPagina.value = '50';
  }
}

/**
 * Debounce para inputs de oportunidades
 */
function debounceOportunidadesInput() {
  if (oportunidadesDebounceTimer) {
    clearTimeout(oportunidadesDebounceTimer);
  }
  oportunidadesDebounceTimer = setTimeout(() => {
    // Pode implementar busca automática aqui se necessário
  }, 500);
}

/**
 * Formata CNPJ enquanto digita
 */
function formatCNPJ(e) {
  let value = e.target.value.replace(/\D/g, '');
  if (value.length > 14) value = value.slice(0, 14);
  
  if (value.length > 12) {
    value = value.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
  } else if (value.length > 8) {
    value = value.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})$/, '$1.$2.$3/$4');
  } else if (value.length > 5) {
    value = value.replace(/^(\d{2})(\d{3})(\d{3})$/, '$1.$2.$3');
  } else if (value.length > 2) {
    value = value.replace(/^(\d{2})(\d{3})$/, '$1.$2');
  }
  
  e.target.value = value;
}

/**
 * Carrega municípios baseado na UF selecionada
 */
function handleUfChange() {
  const uf = elements.oportunidadesUf?.value;
  const municipioSelect = elements.oportunidadesMunicipio;
  
  if (!municipioSelect) return;
  
  if (!uf) {
    municipioSelect.disabled = true;
    municipioSelect.innerHTML = '<option value="">Selecione uma UF primeiro</option>';
    return;
  }
  
  // Por enquanto, deixar o campo habilitado mas sem lista de municípios
  // A API do PNCP aceita código IBGE, mas não temos lista completa aqui
  municipioSelect.disabled = false;
  municipioSelect.innerHTML = '<option value="">Todos os municípios</option>';
  municipioSelect.title = 'Digite o código IBGE do município se necessário';
}

/**
 * Reseta filtros de oportunidades
 */
function resetOportunidadesFilters() {
  if (elements.oportunidadesSearchForm) {
    elements.oportunidadesSearchForm.reset();
  }
  
  // Limpar filtros avançados
  clearAdvancedFilters();
  
  // Resetar datas padrão
  const hoje = new Date();
  const trintaDiasAtras = new Date();
  trintaDiasAtras.setDate(hoje.getDate() - 30);
  
  if (elements.oportunidadesDataInicial) {
    elements.oportunidadesDataInicial.value = trintaDiasAtras.toISOString().split('T')[0];
  }
  if (elements.oportunidadesDataFinal) {
    elements.oportunidadesDataFinal.value = hoje.toISOString().split('T')[0];
  }
  
  // Fechar drawer se estiver aberto
  closeFiltersDrawer();
  
  resetOportunidadesState();
}

/**
 * Reseta estado visual de oportunidades
 */
function resetOportunidadesState() {
  if (elements.oportunidadesResults) {
    elements.oportunidadesResults.style.display = 'none';
  }
  if (elements.emptyOportunidadesState) {
    elements.emptyOportunidadesState.style.display = 'block';
  }
  if (elements.loadingOportunidadesState) {
    elements.loadingOportunidadesState.style.display = 'none';
  }
  if (elements.errorOportunidadesState) {
    elements.errorOportunidadesState.style.display = 'none';
  }
  
  oportunidadesData = [];
  oportunidadesCurrentPage = 1;
  oportunidadesTotalPages = 0;
  oportunidadesFilters = null;
  oportunidadesTamanhoPagina = 50;
  
  if (elements.oportunidadesGrid) {
    elements.oportunidadesGrid.innerHTML = '';
  }
}

/**
 * Handler do formulário de busca
 */
function handleOportunidadesSearch(e) {
  e.preventDefault();
  
  // Coletar todos os filtros (básicos + avançados)
  const filters = {
    // Filtros obrigatórios
    dataInicial: elements.oportunidadesDataInicial?.value,
    dataFinal: elements.oportunidadesDataFinal?.value,
    codigoModalidadeContratacao: parseInt(elements.oportunidadesModalidade?.value),
    
    // Filtros opcionais - Localização geográfica
    uf: elements.oportunidadesUf?.value || null,
    codigoMunicipioIbge: elements.oportunidadesMunicipio?.value ? String(elements.oportunidadesMunicipio.value) : null,
    
    // Filtros opcionais - Órgão
    cnpj: elements.oportunidadesCnpj?.value || null,
    
    // Filtros opcionais - Modo de disputa
    codigoModoDisputa: elements.oportunidadesModoDisputa?.value ? parseInt(elements.oportunidadesModoDisputa.value) : null,
    
    // Filtros opcionais - Unidade administrativa
    codigoUnidadeAdministrativa: elements.oportunidadesUnidadeAdministrativa?.value || null,
    
    // Filtros opcionais - Sistema publicador
    idUsuario: elements.oportunidadesIdUsuario?.value ? parseInt(elements.oportunidadesIdUsuario.value) : null
  };
  
  // Validar campos obrigatórios
  if (!filters.dataInicial || !filters.dataFinal || !filters.codigoModalidadeContratacao) {
    showToast('warning', 'Preencha todos os campos obrigatórios');
    return;
  }
  
  // Validar que data final é maior que inicial
  if (new Date(filters.dataFinal) < new Date(filters.dataInicial)) {
    showToast('error', 'A data final deve ser maior que a data inicial');
    return;
  }
  
  // Obter tamanhoPagina (com validação)
  let tamanhoPagina = 50; // padrão
  if (elements.oportunidadesTamanhoPagina?.value) {
    tamanhoPagina = parseInt(elements.oportunidadesTamanhoPagina.value);
    if (tamanhoPagina > 500) {
      showToast('warning', 'Tamanho da página limitado a 500. Usando 500.');
      tamanhoPagina = 500;
    } else if (tamanhoPagina < 1) {
      showToast('warning', 'Tamanho da página deve ser pelo menos 1. Usando 50.');
      tamanhoPagina = 50;
    }
  }
  
  // Fechar drawer se estiver aberto
  closeFiltersDrawer();
  
  // Armazenar tamanhoPagina para uso em "Carregar mais"
  oportunidadesTamanhoPagina = tamanhoPagina;
  
  loadOportunidades(filters, 1, false, tamanhoPagina);
}

/**
 * Carrega um script dinamicamente
 * @param {string} src - Caminho do script
 * @returns {Promise<void>}
 */
function loadScript(src) {
  return new Promise((resolve, reject) => {
    // Verificar se o script já foi carregado
    const existingScript = document.querySelector(`script[src="${src}"]`);
    if (existingScript) {
      resolve();
      return;
    }
    
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Falha ao carregar script: ${src}`));
    document.head.appendChild(script);
  });
}

/**
 * Carrega oportunidades do PNCP
 * @param {Object} filters - Filtros da busca
 * @param {number} page - Número da página
 * @param {boolean} append - Se true, adiciona aos resultados existentes
 * @param {number} tamanhoPagina - Tamanho da página (padrão: 50, máx: 500)
 */
async function loadOportunidades(filters, page = 1, append = false, tamanhoPagina = 50) {
  if (!elements.oportunidadesGrid) return;
  
  // Salvar filtros
  oportunidadesFilters = filters;
  oportunidadesCurrentPage = page;
  
  // Mostrar loading
  if (!append) {
    elements.emptyOportunidadesState.style.display = 'none';
    elements.errorOportunidadesState.style.display = 'none';
    elements.oportunidadesResults.style.display = 'none';
    elements.loadingOportunidadesState.style.display = 'flex';
    
    oportunidadesData = [];
    if (elements.oportunidadesGrid) {
      elements.oportunidadesGrid.innerHTML = '';
    }
  } else {
    elements.loadMoreBtn.disabled = true;
    elements.loadMoreBtn.innerHTML = '<span class="material-icons">hourglass_empty</span> Carregando...';
  }
  
  try {
    // Verificar se pncpService está disponível
    let service = getPNCPService();
    
    // Se não encontrou, aguardar um pouco e tentar novamente (caso o script ainda esteja carregando)
    if (!service) {
      // Tentar carregar o script dinamicamente se não estiver disponível
      const scripts = Array.from(document.querySelectorAll('script[src]'));
      const hasPncpScript = scripts.some(s => s.src.includes('pncp-service.js'));
      
      if (!hasPncpScript) {
        // Script não foi carregado, tentar carregar dinamicamente
        // Primeiro carregar storage.js se necessário
        const hasStorageScript = scripts.some(s => s.src.includes('storage.js'));
        if (!hasStorageScript) {
          await loadScript('utils/storage.js');
          await new Promise(resolve => setTimeout(resolve, 50));
        }
        // Depois carregar pncp-service.js
        await loadScript('utils/pncp-service.js');
        await new Promise(resolve => setTimeout(resolve, 100));
      } else {
        // Script está no HTML, aguardar carregamento
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      
      service = getPNCPService();
    }
    
    if (!service) {
      // Tentar uma última vez após um delay maior
      await new Promise(resolve => setTimeout(resolve, 300));
      service = getPNCPService();
      
      if (!service) {
        console.error('pncpService não encontrado após múltiplas tentativas. Verificando scripts carregados...');
        console.log('window.pncpService:', typeof window !== 'undefined' ? window.pncpService : 'window não disponível');
        console.log('globalThis.pncpService:', typeof globalThis !== 'undefined' ? globalThis.pncpService : 'globalThis não disponível');
        try {
          console.log('pncpService (global):', typeof pncpService !== 'undefined' ? pncpService : 'não definido');
        } catch (e) {
          console.log('pncpService (global): não acessível (ReferenceError)');
        }
        console.log('Scripts carregados:', Array.from(document.querySelectorAll('script[src]')).map(s => s.src));
        
        // Tentar criar uma instância diretamente como último recurso
        try {
          service = createPNCPServiceDirectly();
          window.pncpService = service;
          console.log('Serviço PNCP criado diretamente (fallback)');
        } catch (e) {
          console.error('Erro ao criar instância:', e);
          throw new Error('Serviço PNCP não disponível. Erro: ' + e.message);
        }
        
        if (!service) {
          throw new Error('Serviço PNCP não disponível. Não foi possível criar instância.');
        }
      }
    }
    
    // Buscar dados
    const result = await service.searchContratacoes(filters, page, tamanhoPagina);
    
    // Atualizar estado
    oportunidadesTotalPages = result.totalPaginas || 0;
    
    // Adicionar dados - API retorna 'data', não 'dados'
    const dadosArray = result.data || result.dados || [];
    
    if (append) {
      oportunidadesData = [...oportunidadesData, ...dadosArray];
    } else {
      oportunidadesData = dadosArray;
    }
    
    // Esconder loading
    elements.loadingOportunidadesState.style.display = 'none';
    
    // Mostrar resultados
    if (oportunidadesData.length === 0 && !append) {
      elements.emptyOportunidadesState.style.display = 'block';
      elements.emptyOportunidadesState.querySelector('h3').textContent = 'Nenhuma oportunidade encontrada';
      elements.emptyOportunidadesState.querySelector('p').textContent = 'Tente ajustar os filtros de busca';
    } else {
      elements.emptyOportunidadesState.style.display = 'none';
      elements.oportunidadesResults.style.display = 'block';
      
      // Atualizar estatísticas
      updateOportunidadesStats(result);
      
      // Renderizar cards
      renderOportunidadesCards(append);
      
      // Mostrar/ocultar botão carregar mais
      if (page < oportunidadesTotalPages) {
        elements.loadMoreContainer.style.display = 'block';
        elements.loadMoreBtn.disabled = false;
        elements.loadMoreBtn.innerHTML = '<span class="material-icons">expand_more</span> Carregar Mais';
      } else {
        elements.loadMoreContainer.style.display = 'none';
      }
    }
  } catch (error) {
    console.error('Erro ao buscar oportunidades:', error);
    
    elements.loadingOportunidadesState.style.display = 'none';
    elements.errorOportunidadesState.style.display = 'block';
    
    let errorMessage = 'Erro ao buscar oportunidades. ';
    if (error.message.includes('timeout') || error.message.includes('network')) {
      errorMessage += 'Verifique sua conexão com a internet.';
    } else if (error.message.includes('429')) {
      errorMessage += 'Muitas requisições. Aguarde alguns instantes.';
    } else {
      errorMessage += error.message || 'Tente novamente mais tarde.';
    }
    
    if (elements.errorOportunidadesMessage) {
      elements.errorOportunidadesMessage.textContent = errorMessage;
    }
    
    showToast('error', 'Erro ao buscar oportunidades');
  }
}

/**
 * Atualiza estatísticas de oportunidades
 */
function updateOportunidadesStats(result) {
  if (!elements.oportunidadesStats) return;
  
  const total = result.totalRegistros || 0;
  const pagina = result.numeroPagina || 1;
  const totalPaginas = result.totalPaginas || 0;
  
  elements.oportunidadesStats.innerHTML = `
    <div class="stats-item">
      <span class="stats-label">Total:</span>
      <span class="stats-value">${total.toLocaleString('pt-BR')}</span>
    </div>
    <div class="stats-item">
      <span class="stats-label">Página:</span>
      <span class="stats-value">${pagina} de ${totalPaginas}</span>
    </div>
    <div class="stats-item">
      <span class="stats-label">Exibindo:</span>
      <span class="stats-value">${oportunidadesData.length} oportunidades</span>
    </div>
  `;
}

/**
 * Renderiza cards de oportunidades
 */
function renderOportunidadesCards(append = false) {
  if (!elements.oportunidadesGrid) {
    return;
  }
  
  // Se não for append, limpar grid
  if (!append) {
    elements.oportunidadesGrid.innerHTML = '';
  }
  
  // Renderizar apenas novos cards (se append) ou todos
  const startIndex = append ? oportunidadesData.length - (oportunidadesData.length - elements.oportunidadesGrid.children.length) : 0;
  const cardsToRender = append ? oportunidadesData.slice(startIndex) : oportunidadesData;
  
  cardsToRender.forEach((oportunidade, index) => {
    try {
      const card = createOportunidadeCard(oportunidade);
      elements.oportunidadesGrid.appendChild(card);
    } catch (e) {
      console.error('Erro ao criar card:', e, oportunidade);
    }
  });
}

/**
 * Cria card de oportunidade
 */
function createOportunidadeCard(oportunidade) {
  const card = document.createElement('div');
  card.className = 'oportunidade-card';
  
  // Formatar valor
  const valor = oportunidade.valorTotalEstimado || 0;
  const valorFormatado = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(valor);
  
  // Formatar datas
  const dataAbertura = oportunidade.dataAberturaProposta 
    ? new Date(oportunidade.dataAberturaProposta).toLocaleDateString('pt-BR')
    : 'N/A';
  const dataEncerramento = oportunidade.dataEncerramentoProposta
    ? new Date(oportunidade.dataEncerramentoProposta).toLocaleDateString('pt-BR')
    : 'N/A';
  
  // Obter informações do órgão
  const orgaoNome = oportunidade.orgaoEntidade?.razaoSocial || oportunidade.orgao?.nome || oportunidade.nomeOrgao || 'Órgão não informado';
  const orgaoUf = oportunidade.unidadeOrgao?.ufSigla || oportunidade.orgao?.uf || oportunidade.uf || '';
  
  // Obter modalidade
  const modalidade = oportunidade.modalidadeNome || oportunidade.modalidade || oportunidade.nomeModalidade || 'Modalidade não informada';
  
  // Obter objeto
  const objeto = oportunidade.objetoCompra || oportunidade.objeto || 'Objeto não informado';
  
  card.innerHTML = `
    <div class="oportunidade-card-header">
      <h3 class="oportunidade-card-title">${escapeHtml(objeto)}</h3>
      <span class="oportunidade-card-badge">${escapeHtml(modalidade)}</span>
    </div>
    <div class="oportunidade-card-body">
      <div class="oportunidade-card-info">
        <span class="info-icon material-icons">attach_money</span>
        <div class="info-content">
          <span class="info-label">Valor Estimado</span>
          <span class="info-value">${valorFormatado}</span>
        </div>
      </div>
      <div class="oportunidade-card-info">
        <span class="info-icon material-icons">business</span>
        <div class="info-content">
          <span class="info-label">Órgão</span>
          <span class="info-value">${escapeHtml(orgaoNome)} ${orgaoUf ? `- ${orgaoUf}` : ''}</span>
        </div>
      </div>
      <div class="oportunidade-card-info">
        <span class="info-icon material-icons">event</span>
        <div class="info-content">
          <span class="info-label">Abertura</span>
          <span class="info-value">${dataAbertura}</span>
        </div>
      </div>
      <div class="oportunidade-card-info">
        <span class="info-icon material-icons">event_busy</span>
        <div class="info-content">
          <span class="info-label">Encerramento</span>
          <span class="info-value">${dataEncerramento}</span>
        </div>
      </div>
    </div>
    <div class="oportunidade-card-footer">
      <button class="btn btn-sm btn-outline" onclick="window.open('https://pncp.gov.br', '_blank')">
        <span class="material-icons">open_in_new</span>
        Ver no PNCP
      </button>
    </div>
  `;
  
  return card;
}

/**
 * Escapa HTML para prevenir XSS
 */
function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Handler do botão "Carregar Mais"
 */
function handleLoadMore() {
  if (!oportunidadesFilters) return;
  
  const nextPage = oportunidadesCurrentPage + 1;
  if (nextPage > oportunidadesTotalPages) return;
  
  loadOportunidades(oportunidadesFilters, nextPage, true, oportunidadesTamanhoPagina);
}

