/**
 * Keyboard Navigation - LicitaIA
 * Gerencia navegação por teclado e acessibilidade
 */

class KeyboardNavigation {
  constructor() {
    this.isKeyboardMode = false;
    this.init();
  }

  /**
   * Inicializa sistema de navegação por teclado
   */
  init() {
    // Detecta uso do teclado
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Tab' || e.key === 'Enter' || e.key === ' ' || e.key.startsWith('Arrow')) {
        this.enableKeyboardMode();
      }
    });

    // Detecta uso do mouse
    document.addEventListener('mousedown', () => {
      this.disableKeyboardMode();
    });

    // Shortcuts globais
    document.addEventListener('keydown', (e) => {
      this.handleGlobalShortcuts(e);
    });
  }

  /**
   * Ativa modo de navegação por teclado
   */
  enableKeyboardMode() {
    if (!this.isKeyboardMode) {
      document.body.classList.add('keyboard-navigation');
      this.isKeyboardMode = true;
    }
  }

  /**
   * Desativa modo de navegação por teclado
   */
  disableKeyboardMode() {
    if (this.isKeyboardMode) {
      document.body.classList.remove('keyboard-navigation');
      this.isKeyboardMode = false;
    }
  }

  /**
   * Gerencia atalhos de teclado globais
   */
  handleGlobalShortcuts(e) {
    // Ignora se está digitando em input/textarea
    if (e.target.matches('input, textarea, select')) {
      return;
    }

    // Ctrl/Cmd + K: Busca rápida
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      const searchInput = document.getElementById('search-input');
      if (searchInput) {
        searchInput.focus();
      }
    }

    // Ctrl/Cmd + N: Novo edital
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
      e.preventDefault();
      const navNovo = document.getElementById('nav-novo');
      if (navNovo) {
        navNovo.click();
      }
    }

    // Ctrl/Cmd + L: Lista de editais
    if ((e.ctrlKey || e.metaKey) && e.key === 'l') {
      e.preventDefault();
      const navEditais = document.getElementById('nav-editais');
      if (navEditais) {
        navEditais.click();
      }
    }

    // Ctrl/Cmd + ,: Configurações
    if ((e.ctrlKey || e.metaKey) && e.key === ',') {
      e.preventDefault();
      const navConfig = document.getElementById('nav-config');
      if (navConfig) {
        navConfig.click();
      }
    }

    // Esc: Fecha modais/drawers
    if (e.key === 'Escape') {
      this.handleEscape();
    }

    // Números 1-7: Navegação rápida
    if (e.key >= '1' && e.key <= '7' && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      this.handleNumberShortcut(e.key);
    }
  }

  /**
   * Gerencia tecla Escape
   */
  handleEscape() {
    // Fecha modais
    const modals = document.querySelectorAll('[role="dialog"][style*="display: block"], .modal.show, .color-picker-modal.show');
    modals.forEach(modal => {
      const closeBtn = modal.querySelector('[aria-label*="Fechar"], .close, .modal-close');
      if (closeBtn) {
        closeBtn.click();
      }
    });

    // Remove focus de elementos
    document.activeElement?.blur();
  }

  /**
   * Gerencia atalhos numéricos (1-7 para navegação)
   */
  handleNumberShortcut(number) {
    const navItems = document.querySelectorAll('.nav-item');
    const index = parseInt(number) - 1;
    if (navItems[index]) {
      navItems[index].click();
    }
  }

  /**
   * Trap focus dentro de modal
   * @param {HTMLElement} container - Container do modal
   */
  trapFocus(container) {
    const focusableElements = container.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    const handleTab = (e) => {
      if (e.key !== 'Tab') return;

      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement.focus();
        }
      } else {
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    };

    container.addEventListener('keydown', handleTab);

    // Retorna função para limpar listener
    return () => {
      container.removeEventListener('keydown', handleTab);
    };
  }

  /**
   * Anuncia mensagem para screen readers
   * @param {string} message - Mensagem para anunciar
   * @param {string} priority - 'polite' ou 'assertive'
   */
  announce(message, priority = 'polite') {
    const announcer = this.getOrCreateAnnouncer(priority);
    announcer.textContent = message;
    
    // Limpa após 1 segundo
    setTimeout(() => {
      announcer.textContent = '';
    }, 1000);
  }

  /**
   * Obtém ou cria elemento de anúncio
   */
  getOrCreateAnnouncer(priority) {
    const id = `sr-announcer-${priority}`;
    let announcer = document.getElementById(id);
    
    if (!announcer) {
      announcer = document.createElement('div');
      announcer.id = id;
      announcer.className = 'sr-only';
      announcer.setAttribute('role', 'status');
      announcer.setAttribute('aria-live', priority);
      announcer.setAttribute('aria-atomic', 'true');
      document.body.appendChild(announcer);
    }
    
    return announcer;
  }
}

// Inicializa automaticamente
const keyboardNav = new KeyboardNavigation();

// Exporta para uso global
if (typeof window !== 'undefined') {
  window.keyboardNav = keyboardNav;
  window.KeyboardNavigation = KeyboardNavigation;
}

