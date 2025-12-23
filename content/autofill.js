/**
 * Autofill Engine - Preenchimento Seguro de Formulários
 * Preenche campos de formulário de forma segura, disparando eventos nativos
 */

// Carrega dependências
let formatter = null;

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

class AutofillEngine {
  constructor() {
    this.filledFields = new Map();
    this.highlightStyle = null;
    this.init();
  }
  
  /**
   * Inicializa o engine
   */
  async init() {
    await loadFormatter();
    
    // Cria estilo para highlight
    this.createHighlightStyle();
    
    // Escuta mensagens
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.type === 'AUTOFILL_FORM') {
        this.fillForm(request.matches, request.profile)
          .then(result => sendResponse({ success: true, result }))
          .catch(error => sendResponse({ success: false, error: error.message }));
        return true;
      }
      
      if (request.type === 'GET_AUTOFILL_PREVIEW') {
        const preview = this.getPreview(request.matches, request.profile);
        sendResponse({ success: true, preview });
        return true;
      }
      
      if (request.type === 'CLEAR_HIGHLIGHTS') {
        this.clearHighlights();
        sendResponse({ success: true });
        return true;
      }
      
      return false;
    });
  }
  
  /**
   * Cria estilo CSS para highlight
   */
  createHighlightStyle() {
    if (this.highlightStyle) return;
    
    const style = document.createElement('style');
    style.id = 'licitaia-autofill-style';
    style.textContent = `
      .licitaia-filled {
        border: 2px solid #10B981 !important;
        background-color: #F0FDF4 !important;
        box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.1) !important;
        transition: all 0.2s ease !important;
      }
      
      .licitaia-filled:focus {
        border-color: #059669 !important;
        box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.2) !important;
      }
    `;
    
    document.head.appendChild(style);
    this.highlightStyle = style;
  }
  
  /**
   * Valida se campo pode ser preenchido
   * @param {HTMLElement} element - Elemento do campo
   * @returns {boolean} True se pode preencher
   */
  validateField(element) {
    if (!element) return false;
    
    // Não preenche campos de senha
    if (element.type === 'password') return false;
    
    // Não preenche campos hidden
    if (element.type === 'hidden') return false;
    
    // Não preenche campos desabilitados (mas pode preencher readonly)
    if (element.disabled) return false;
    
    // Verifica se está visível
    const style = window.getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return false;
    }
    
    // Verifica se está dentro de um iframe (pode não ser acessível)
    try {
      if (element.ownerDocument !== document) {
        // Campo está em iframe - verifica same-origin
        const iframe = element.ownerDocument.defaultView?.frameElement;
        if (iframe && iframe.src && !iframe.src.startsWith(window.location.origin)) {
          console.warn('Campo em iframe de origem diferente, pode não ser acessível');
          return false;
        }
      }
    } catch (e) {
      // Erro ao acessar iframe (cross-origin)
      console.warn('Não foi possível validar campo em iframe:', e);
      return false;
    }
    
    // Verifica se campo está dentro de elemento oculto
    let parent = element.parentElement;
    while (parent && parent !== document.body) {
      const parentStyle = window.getComputedStyle(parent);
      if (parentStyle.display === 'none' || parentStyle.visibility === 'hidden') {
        return false;
      }
      parent = parent.parentElement;
    }
    
    return true;
  }
  
  /**
   * Obtém valor do perfil baseado no tipo de campo
   * @param {string} fieldType - Tipo de campo
   * @param {Object} profile - Perfil da empresa
   * @returns {string} Valor a preencher
   */
  getProfileValue(fieldType, profile) {
    if (!profile) return '';
    
    switch (fieldType) {
      case 'cnpj':
        return profile.cnpj || '';
      case 'razaoSocial':
        return profile.razaoSocial || '';
      case 'nomeFantasia':
        return profile.nomeFantasia || '';
      case 'logradouro':
        return profile.endereco?.logradouro || '';
      case 'numero':
        return profile.endereco?.numero || '';
      case 'complemento':
        return profile.endereco?.complemento || '';
      case 'bairro':
        return profile.endereco?.bairro || '';
      case 'cidade':
        return profile.endereco?.cidade || '';
      case 'uf':
        return profile.endereco?.uf || '';
      case 'cep':
        return profile.endereco?.cep || '';
      case 'responsavelNome':
        return profile.responsavelLegal?.nome || '';
      case 'responsavelCpf':
        return profile.responsavelLegal?.cpf || '';
      case 'responsavelCargo':
        return profile.responsavelLegal?.cargo || '';
      case 'email':
        return profile.contato?.email || '';
      case 'telefone':
        return profile.contato?.telefone || '';
      default:
        return '';
    }
  }
  
  /**
   * Formata valor baseado no tipo de campo
   * @param {string} value - Valor a formatar
   * @param {string} fieldType - Tipo de campo
   * @returns {string} Valor formatado
   */
  formatValue(value, fieldType) {
    if (!formatter || !value) return value;
    
    return formatter.formatByType(value, fieldType);
  }
  
  /**
   * Preenche um campo individual
   * @param {HTMLElement} element - Elemento do campo
   * @param {string} value - Valor a preencher
   * @param {string} fieldType - Tipo de campo
   * @returns {Promise<boolean>} True se preenchido com sucesso
   */
  async fillField(element, value, fieldType) {
    if (!this.validateField(element)) {
      return false;
    }
    
    if (!value) {
      return false;
    }
    
    try {
      // Formata valor se necessário
      const formattedValue = this.formatValue(value, fieldType);
      
      // Preenche campo
      if (element.tagName === 'SELECT') {
        // Para select, tenta encontrar option com o valor
        const options = Array.from(element.options);
        const matchingOption = options.find(opt => 
          opt.value === formattedValue || 
          opt.text === formattedValue ||
          opt.value === value ||
          opt.text === value
        );
        
        if (matchingOption) {
          element.value = matchingOption.value;
        } else {
          // Tenta definir diretamente
          element.value = formattedValue;
        }
      } else {
        // Para input e textarea
        element.value = formattedValue;
      }
      
      // Dispara eventos nativos para validação do site
      this.dispatchNativeEvents(element);
      
      // Destaca campo
      this.highlightField(element);
      
      // Armazena referência
      const key = `${element.tagName}-${element.id || element.name || 'field'}`;
      this.filledFields.set(key, {
        element,
        fieldType,
        originalValue: element.value,
        filledAt: Date.now()
      });
      
      return true;
    } catch (error) {
      console.error('Erro ao preencher campo:', error);
      return false;
    }
  }
  
  /**
   * Dispara eventos nativos para acionar validações do site
   * @param {HTMLElement} element - Elemento do campo
   */
  dispatchNativeEvents(element) {
    try {
      // Eventos na ordem correta (simula interação do usuário)
      const events = [
        new Event('focus', { bubbles: true, cancelable: true }),
        new Event('input', { bubbles: true, cancelable: true }),
        new Event('change', { bubbles: true, cancelable: true }),
        new Event('blur', { bubbles: true, cancelable: true })
      ];
      
      // Dispara eventos sequencialmente
      events.forEach((event, index) => {
        setTimeout(() => {
          element.dispatchEvent(event);
        }, index * 10); // Pequeno delay entre eventos
      });
      
      // Também dispara eventos customizados que alguns frameworks usam
      if (element.dispatchEvent) {
        // React - usa InputEvent para melhor compatibilidade
        const reactInputEvent = new InputEvent('input', {
          bubbles: true,
          cancelable: true,
          data: element.value
        });
        Object.defineProperty(reactInputEvent, 'target', { 
          value: element, 
          enumerable: true,
          writable: false,
          configurable: true
        });
        element.dispatchEvent(reactInputEvent);
        
        // Vue - também usa InputEvent
        const vueInputEvent = new InputEvent('input', {
          bubbles: true,
          cancelable: true,
          data: element.value
        });
        Object.defineProperty(vueInputEvent, 'target', { 
          value: element, 
          enumerable: true,
          writable: false,
          configurable: true
        });
        element.dispatchEvent(vueInputEvent);
        
        // Angular - pode usar eventos customizados
        const angularEvent = new CustomEvent('ngModelChange', {
          bubbles: true,
          detail: element.value
        });
        element.dispatchEvent(angularEvent);
      }
      
      // Aguarda um pouco para validações assíncronas
      setTimeout(() => {
        element.dispatchEvent(new Event('blur', { bubbles: true }));
        // Alguns sites usam eventos de validação customizados
        element.dispatchEvent(new Event('validate', { bubbles: true }));
      }, 150);
      
    } catch (error) {
      console.warn('Erro ao disparar eventos nativos:', error);
      // Fallback: pelo menos tenta disparar eventos básicos
      try {
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
      } catch (e) {
        console.error('Erro crítico ao disparar eventos:', e);
      }
    }
  }
  
  /**
   * Destaca campo preenchido
   * @param {HTMLElement} element - Elemento do campo
   */
  highlightField(element) {
    if (!element) return;
    
    element.classList.add('licitaia-filled');
    
    // Remove highlight após alguns segundos (opcional)
    // setTimeout(() => {
    //   element.classList.remove('licitaia-filled');
    // }, 5000);
  }
  
  /**
   * Remove highlight de um campo
   * @param {HTMLElement} element - Elemento do campo
   */
  removeHighlight(element) {
    if (!element) return;
    element.classList.remove('licitaia-filled');
  }
  
  /**
   * Remove todos os highlights
   */
  clearHighlights() {
    this.filledFields.forEach((data, key) => {
      if (data.element) {
        this.removeHighlight(data.element);
      }
    });
    this.filledFields.clear();
  }
  
  /**
   * Preenche formulário completo
   * @param {Array} matches - Array de matches de campos
   * @param {Object} profile - Perfil da empresa
   * @returns {Promise<Object>} Resultado do preenchimento
   */
  async fillForm(matches, profile) {
    if (!matches || matches.length === 0) {
      return { success: false, error: 'Nenhum campo para preencher' };
    }
    
    if (!profile) {
      return { success: false, error: 'Perfil da empresa não encontrado' };
    }
    
    const results = {
      filled: 0,
      failed: 0,
      fields: []
    };
    
    // Preenche cada campo
    for (const match of matches) {
      const { element, fieldType } = match;
      const value = this.getProfileValue(fieldType, profile);
      
      if (value) {
        const success = await this.fillField(element, value, fieldType);
        
        if (success) {
          results.filled++;
          results.fields.push({
            fieldType,
            element: {
              id: element.id,
              name: element.name,
              tagName: element.tagName
            },
            value: this.formatValue(value, fieldType)
          });
        } else {
          results.failed++;
        }
      } else {
        results.failed++;
      }
    }
    
    return {
      success: results.filled > 0,
      ...results
    };
  }
  
  /**
   * Obtém preview do preenchimento (sem preencher de fato)
   * @param {Array} matches - Array de matches de campos
   * @param {Object} profile - Perfil da empresa
   * @returns {Array} Array com preview dos campos
   */
  getPreview(matches, profile) {
    if (!matches || !profile) return [];
    
    return matches.map(match => {
      const { element, fieldType } = match;
      const value = this.getProfileValue(fieldType, profile);
      const formattedValue = this.formatValue(value, fieldType);
      
      return {
        fieldType,
        element: {
          id: element.id,
          name: element.name,
          placeholder: element.placeholder,
          tagName: element.tagName
        },
        value: formattedValue,
        originalValue: element.value || '',
        canFill: this.validateField(element) && !!value
      };
    });
  }
  
  /**
   * Obtém informações sobre campos preenchidos
   * @returns {Object} Informações sobre preenchimento
   */
  getFilledFieldsInfo() {
    return {
      count: this.filledFields.size,
      fields: Array.from(this.filledFields.values()).map(data => ({
        fieldType: data.fieldType,
        element: {
          id: data.element.id,
          name: data.element.name,
          tagName: data.element.tagName
        },
        filledAt: data.filledAt
      }))
    };
  }
}

// Inicializa engine quando o script carrega
let autofillEngine = null;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    autofillEngine = new AutofillEngine();
  });
} else {
  autofillEngine = new AutofillEngine();
}

// Exporta para uso global
if (typeof window !== 'undefined') {
  window.AutofillEngine = AutofillEngine;
  window.autofillEngine = autofillEngine;
}
