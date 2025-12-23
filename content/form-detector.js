/**
 * Form Detector - Detecção Inteligente de Formulários
 * Detecta formulários na página e identifica campos relevantes usando Field Matcher
 */

// Carrega dependências
let FieldMatcher = null;
let formatter = null;

// Carrega Field Matcher
async function loadFieldMatcher() {
  if (FieldMatcher) return FieldMatcher;
  
  try {
    const scriptUrl = chrome.runtime.getURL('utils/field-matcher.js');
    const code = await fetch(scriptUrl).then(r => r.text());
    
    // Executa código em contexto isolado
    const script = document.createElement('script');
    script.textContent = code;
    document.head.appendChild(script);
    
    FieldMatcher = window.FieldMatcher;
    return FieldMatcher;
  } catch (error) {
    console.error('Erro ao carregar Field Matcher:', error);
    return null;
  }
}

// Carrega Formatter
async function loadFormatter() {
  if (formatter) return formatter;
  
  try {
    const scriptUrl = chrome.runtime.getURL('utils/formatter.js');
    const code = await fetch(scriptUrl).then(r => r.text());
    
    const script = document.createElement('script');
    script.textContent = code;
    document.head.appendChild(script);
    
    formatter = window.formatter;
    return formatter;
  } catch (error) {
    console.error('Erro ao carregar Formatter:', error);
    return null;
  }
}

class FormDetector {
  constructor() {
    this.forms = [];
    this.fieldMatches = new Map();
    this.observer = null;
    this.isWatching = false;
    this.matcher = null;
    this.scanDebounce = null;
    this.init();
  }
  
  /**
   * Inicializa o detector
   */
  async init() {
    // Carrega dependências
    await loadFieldMatcher();
    await loadFormatter();
    
    if (FieldMatcher) {
      this.matcher = new FieldMatcher();
    }
    
    // Detecta formulários iniciais
    this.detectForms();
    
    // Inicia monitoramento de mudanças
    this.watchForChanges();
    
    // Escuta mensagens do popup/service worker
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.type === 'DETECT_FORMS') {
        this.detectForms();
        sendResponse({ 
          success: true, 
          forms: this.forms.length,
          matches: Array.from(this.fieldMatches.values())
        });
        return true;
      }
      
      if (request.type === 'DETECT_FIELDS') {
        this.detectForms();
        const matches = this.getFieldMatches();
        sendResponse({ 
          success: true, 
          matches: matches
        });
        return true;
      }
      
      return false;
    });
  }
  
  /**
   * Detecta todos os formulários na página
   * @returns {Array} Array de formulários detectados
   */
  detectForms() {
    this.forms = [];
    
    // Busca elementos <form>
    const formElements = document.querySelectorAll('form');
    formElements.forEach(form => {
      if (this.isFormVisible(form)) {
        this.forms.push({
          element: form,
          id: form.id || null,
          name: form.name || null,
          fields: this.getFormFields(form)
        });
      }
    });
    
    // Se não encontrou <form>, busca campos de input soltos
    if (this.forms.length === 0) {
      const inputs = document.querySelectorAll('input[type="text"], input[type="email"], input[type="tel"], textarea, select');
      if (inputs.length > 0) {
        // Cria formulário virtual
        this.forms.push({
          element: null,
          id: 'virtual-form',
          name: 'virtual-form',
          fields: Array.from(inputs).filter(input => this.isFieldVisible(input))
        });
      }
    }
    
    // Identifica campos em cada formulário
    this.forms.forEach(form => {
      this.identifyFields(form);
    });
    
    return this.forms;
  }
  
  /**
   * Verifica se formulário está visível
   * @param {HTMLElement} form - Elemento do formulário
   * @returns {boolean} True se visível
   */
  isFormVisible(form) {
    const style = window.getComputedStyle(form);
    return style.display !== 'none' && 
           style.visibility !== 'hidden' && 
           style.opacity !== '0';
  }
  
  /**
   * Verifica se campo está visível
   * @param {HTMLElement} field - Elemento do campo
   * @returns {boolean} True se visível
   */
  isFieldVisible(field) {
    const style = window.getComputedStyle(field);
    return style.display !== 'none' && 
           style.visibility !== 'hidden' && 
           style.opacity !== '0' &&
           !field.disabled &&
           field.type !== 'hidden';
  }
  
  /**
   * Obtém todos os campos de um formulário
   * @param {HTMLElement} form - Elemento do formulário
   * @returns {Array} Array de campos
   */
  getFormFields(form) {
    if (!form) return [];
    
    const selectors = 'input, textarea, select';
    const fields = form.querySelectorAll ? form.querySelectorAll(selectors) : [];
    
    return Array.from(fields).filter(field => {
      const type = field.type || 'text';
      return !['hidden', 'submit', 'button', 'reset', 'password'].includes(type) &&
             this.isFieldVisible(field);
    });
  }
  
  /**
   * Identifica campos em um formulário usando Field Matcher
   * @param {Object} form - Objeto do formulário
   */
  identifyFields(form) {
    if (!this.matcher || !form.fields) return;
    
    form.fields.forEach(field => {
      const match = this.matcher.matchField(field);
      
      if (match) {
        const key = `${form.id || 'form'}-${field.id || field.name || 'field'}`;
        this.fieldMatches.set(key, {
          ...match,
          formId: form.id,
          formName: form.name
        });
      }
    });
  }
  
  /**
   * Obtém todos os matches de campos
   * @returns {Array} Array de matches
   */
  getFieldMatches() {
    return Array.from(this.fieldMatches.values());
  }
  
  /**
   * Obtém matches agrupados por formulário
   * @returns {Object} Objeto com matches por formulário
   */
  getFieldMatchesByForm() {
    const grouped = {};
    
    this.fieldMatches.forEach((match, key) => {
      const formId = match.formId || 'virtual-form';
      if (!grouped[formId]) {
        grouped[formId] = [];
      }
      grouped[formId].push(match);
    });
    
    return grouped;
  }
  
  /**
   * Calcula score de confiança do formulário
   * @param {Object} form - Objeto do formulário
   * @returns {number} Score de 0 a 100
   */
  calculateFormScore(form) {
    const matches = Array.from(this.fieldMatches.values())
      .filter(m => m.formId === form.id);
    
    if (matches.length === 0) return 0;
    
    // Score médio dos matches
    const avgScore = matches.reduce((sum, m) => sum + m.score, 0) / matches.length;
    
    // Bonus por quantidade de campos detectados
    const quantityBonus = Math.min(matches.length * 5, 20);
    
    return Math.min(avgScore + quantityBonus, 100);
  }
  
  /**
   * Monitora mudanças no DOM (para SPAs)
   */
  watchForChanges() {
    if (this.isWatching) return;
    this.isWatching = true;
    
    // Debounce para evitar muitas re-escaneamentos
    const debouncedScan = () => {
      if (this.scanDebounce) {
        clearTimeout(this.scanDebounce);
      }
      this.scanDebounce = setTimeout(() => {
        this.detectForms();
      }, 500);
    };
    
    // MutationObserver para detectar mudanças
    this.observer = new MutationObserver((mutations) => {
      let shouldRescan = false;
      
      mutations.forEach((mutation) => {
        // Verifica se foram adicionados novos elementos
        if (mutation.addedNodes.length > 0) {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === 1) { // Element node
              // Verifica se é um formulário ou campo
              if (node.tagName === 'FORM' || 
                  node.tagName === 'INPUT' ||
                  node.tagName === 'TEXTAREA' ||
                  node.tagName === 'SELECT' ||
                  (node.querySelector && (node.querySelector('form') || node.querySelector('input')))) {
                shouldRescan = true;
              }
            }
          });
        }
        
        // Verifica se atributos foram modificados (pode indicar campo sendo habilitado)
        if (mutation.type === 'attributes' && 
            (mutation.attributeName === 'style' || 
             mutation.attributeName === 'class' ||
             mutation.attributeName === 'disabled' ||
             mutation.attributeName === 'readonly' ||
             mutation.attributeName === 'hidden')) {
          shouldRescan = true;
        }
        
        // Verifica se elementos foram removidos (pode indicar mudança de página em SPA)
        if (mutation.removedNodes.length > 0) {
          mutation.removedNodes.forEach((node) => {
            if (node.nodeType === 1 && 
                (node.tagName === 'FORM' || node.querySelector?.('form'))) {
              shouldRescan = true;
            }
          });
        }
      });
      
      if (shouldRescan) {
        debouncedScan();
      }
    });
    
    // Observa mudanças no body
    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class', 'disabled', 'readonly', 'hidden']
    });
    
    // Também observa mudanças em history (para SPAs que usam history API)
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;
    
    history.pushState = function(...args) {
      originalPushState.apply(history, args);
      debouncedScan();
    };
    
    history.replaceState = function(...args) {
      originalReplaceState.apply(history, args);
      debouncedScan();
    };
    
    // Observa eventos de popstate (navegação back/forward)
    window.addEventListener('popstate', debouncedScan);
  }
  
  /**
   * Para o monitoramento
   */
  stopWatching() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    this.isWatching = false;
    
    if (this.scanDebounce) {
      clearTimeout(this.scanDebounce);
      this.scanDebounce = null;
    }
  }
  
  /**
   * Obtém informações do detector
   * @returns {Object} Informações sobre formulários detectados
   */
  getInfo() {
    return {
      formsCount: this.forms.length,
      matchesCount: this.fieldMatches.size,
      forms: this.forms.map(form => ({
        id: form.id,
        name: form.name,
        fieldsCount: form.fields ? form.fields.length : 0,
        score: this.calculateFormScore(form)
      })),
      matches: this.getFieldMatches()
    };
  }
}

// Inicializa detector quando o script carrega
let detector = null;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    detector = new FormDetector();
  });
} else {
  detector = new FormDetector();
}

// Exporta para uso global
if (typeof window !== 'undefined') {
  window.FormDetector = FormDetector;
  window.formDetector = detector;
}
