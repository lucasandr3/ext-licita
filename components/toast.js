/**
 * Toast Notification System - LicitaIA
 * Sistema elegante de notificações toast
 */

class ToastManager {
  constructor() {
    this.container = null;
    this.toasts = new Map();
    this.init();
  }

  /**
   * Inicializa o sistema de toast
   */
  init() {
    // Cria container se não existir
    if (!document.getElementById('toast-container')) {
      this.container = document.createElement('div');
      this.container.id = 'toast-container';
      this.container.className = 'toast-container';
      document.body.appendChild(this.container);
    } else {
      this.container = document.getElementById('toast-container');
    }
  }

  /**
   * Mostra um toast
   * @param {string} message - Mensagem do toast
   * @param {string} type - Tipo: success, error, warning, info
   * @param {number} duration - Duração em ms (0 = infinito)
   * @returns {string} - ID do toast
   */
  show(message, type = 'info', duration = 3000) {
    const id = this.generateId();
    const toast = this.createToast(id, message, type, duration);
    
    this.container.appendChild(toast);
    this.toasts.set(id, toast);
    
    // Anima entrada
    requestAnimationFrame(() => {
      toast.classList.add('show');
    });
    
    // Remove automaticamente após duration
    if (duration > 0) {
      setTimeout(() => {
        this.hide(id);
      }, duration);
    }
    
    return id;
  }

  /**
   * Cria elemento do toast
   */
  createToast(id, message, type, duration) {
    const toast = document.createElement('div');
    toast.id = `toast-${id}`;
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'polite');
    
    // Ícone baseado no tipo
    const icons = {
      success: 'check_circle',
      error: 'error',
      warning: 'warning',
      info: 'info'
    };
    
    toast.innerHTML = `
      <div class="toast-icon">
        <span class="material-icons">${icons[type] || 'info'}</span>
      </div>
      <div class="toast-content">
        <div class="toast-message">${message}</div>
      </div>
      <button class="toast-close" aria-label="Fechar notificação">
        <span class="material-icons">close</span>
      </button>
      ${duration > 0 ? `
        <div class="toast-progress">
          <div class="toast-progress-fill" style="animation-duration: ${duration}ms;"></div>
        </div>
      ` : ''}
    `;
    
    // Event listener para fechar
    const closeBtn = toast.querySelector('.toast-close');
    closeBtn.addEventListener('click', () => this.hide(id));
    
    return toast;
  }

  /**
   * Esconde um toast
   */
  hide(id) {
    const toast = this.toasts.get(id);
    if (!toast) return;
    
    toast.classList.remove('show');
    toast.classList.add('hide');
    
    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
      this.toasts.delete(id);
    }, 300);
  }

  /**
   * Remove todos os toasts
   */
  hideAll() {
    this.toasts.forEach((toast, id) => {
      this.hide(id);
    });
  }

  /**
   * Gera ID único
   */
  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  /**
   * Atalhos para tipos específicos
   */
  success(message, duration = 3000) {
    return this.show(message, 'success', duration);
  }

  error(message, duration = 4000) {
    return this.show(message, 'error', duration);
  }

  warning(message, duration = 3500) {
    return this.show(message, 'warning', duration);
  }

  info(message, duration = 3000) {
    return this.show(message, 'info', duration);
  }
}

// Cria instância global
const toast = new ToastManager();

// Exporta para uso global
if (typeof window !== 'undefined') {
  window.toast = toast;
  window.ToastManager = ToastManager;
}

// Exporta para módulos
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ToastManager, toast };
}

