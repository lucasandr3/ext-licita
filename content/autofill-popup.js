/**
 * Autofill Popup - Popup Float com Tiles
 * Interface flutuante para interação com autopreenchimento
 */

class AutofillPopup {
  constructor() {
    this.popup = null;
    this.isMinimized = false;
    this.isDragging = false;
    this.dragOffset = { x: 0, y: 0 };
    this.currentPreview = null;
    this.init();
  }
  
  /**
   * Inicializa o popup
   */
  init() {
    this.createPopup();
    this.setupEventListeners();
    
    // Escuta mensagens
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.type === 'SHOW_AUTOFILL_POPUP') {
        this.show();
        sendResponse({ success: true });
      }
      
      if (request.type === 'HIDE_AUTOFILL_POPUP') {
        this.hide();
        sendResponse({ success: true });
      }
      
      if (request.type === 'UPDATE_PREVIEW') {
        this.updatePreview(request.preview);
        sendResponse({ success: true });
      }
      
      return true;
    });
  }
  
  /**
   * Cria o elemento do popup
   */
  createPopup() {
    // Remove popup existente se houver
    const existing = document.getElementById('licitaia-autofill-popup');
    if (existing) existing.remove();
    
    // Carrega CSS
    this.loadCSS();
    
    // Cria popup
    this.popup = document.createElement('div');
    this.popup.id = 'licitaia-autofill-popup';
    this.popup.innerHTML = `
      <div id="licitaia-autofill-popup-header">
        <h3 id="licitaia-autofill-popup-title">LicitaIA Autofill</h3>
        <div id="licitaia-autofill-popup-controls">
          <button id="licitaia-autofill-popup-minimize" title="Minimizar">−</button>
          <button id="licitaia-autofill-popup-close" title="Fechar">×</button>
        </div>
      </div>
      <div id="licitaia-autofill-popup-content">
        ${this.createTiles()}
        <div id="licitaia-autofill-preview" style="display: none;"></div>
        <div id="licitaia-autofill-profile" style="display: none;"></div>
      </div>
    `;
    
    document.body.appendChild(this.popup);
  }
  
  /**
   * Carrega CSS do popup
   */
  loadCSS() {
    if (document.getElementById('licitaia-autofill-popup-style')) return;
    
    const link = document.createElement('link');
    link.id = 'licitaia-autofill-popup-style';
    link.rel = 'stylesheet';
    link.href = chrome.runtime.getURL('content/autofill-popup.css');
    document.head.appendChild(link);
  }
  
  /**
   * Cria tiles da interface
   */
  createTiles() {
    return `
      <div class="licitaia-tiles-grid">
        <div class="licitaia-tile" data-tile="fill">
          <div class="licitaia-tile-icon">✏️</div>
          <h4 class="licitaia-tile-title">Preencher</h4>
          <p class="licitaia-tile-description">Preencher formulário</p>
        </div>
        <div class="licitaia-tile" data-tile="detect">
          <div class="licitaia-tile-icon">🔍</div>
          <h4 class="licitaia-tile-title">Detectar</h4>
          <p class="licitaia-tile-description">Detectar campos</p>
        </div>
        <div class="licitaia-tile" data-tile="config">
          <div class="licitaia-tile-icon">⚙️</div>
          <h4 class="licitaia-tile-title">Configurar</h4>
          <p class="licitaia-tile-description">Configurar perfil</p>
        </div>
        <div class="licitaia-tile" data-tile="profile">
          <div class="licitaia-tile-icon">👤</div>
          <h4 class="licitaia-tile-title">Ver Perfil</h4>
          <p class="licitaia-tile-description">Ver dados salvos</p>
        </div>
      </div>
      <div id="licitaia-autofill-status"></div>
    `;
  }
  
  /**
   * Configura event listeners
   */
  setupEventListeners() {
    if (!this.popup) return;
    
    // Tiles
    this.popup.querySelectorAll('.licitaia-tile').forEach(tile => {
      tile.addEventListener('click', () => {
        const tileId = tile.getAttribute('data-tile');
        this.handleTileClick(tileId);
      });
    });
    
    // Botões de controle
    const minimizeBtn = this.popup.querySelector('#licitaia-autofill-popup-minimize');
    const closeBtn = this.popup.querySelector('#licitaia-autofill-popup-close');
    
    if (minimizeBtn) {
      minimizeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleMinimize();
      });
    }
    
    if (closeBtn) {
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.hide();
      });
    }
    
    // Drag and drop
    const header = this.popup.querySelector('#licitaia-autofill-popup-header');
    if (header) {
      header.addEventListener('mousedown', (e) => {
        this.startDrag(e);
      });
    }
    
    document.addEventListener('mousemove', (e) => {
      if (this.isDragging) {
        this.onDrag(e);
      }
    });
    
    document.addEventListener('mouseup', () => {
      if (this.isDragging) {
        this.stopDrag();
      }
    });
  }
  
  /**
   * Processa clique em tile
   * @param {string} tileId - ID do tile clicado
   */
  async handleTileClick(tileId) {
    switch (tileId) {
      case 'fill':
        await this.handleFillForm();
        break;
      case 'detect':
        await this.handleDetectFields();
        break;
      case 'config':
        this.handleOpenConfig();
        break;
      case 'profile':
        await this.handleShowProfile();
        break;
    }
  }
  
  /**
   * Preenche formulário
   */
  async handleFillForm() {
    this.showStatus('Detectando campos...', 'info');
    
    try {
      // Obtém perfil da empresa
      const profile = await this.getCompanyProfile();
      if (!profile) {
        this.showStatus('Perfil da empresa não configurado. Configure em Configurações.', 'error');
        return;
      }
      
      // Detecta campos
      const matches = await this.detectFields();
      if (!matches || matches.length === 0) {
        this.showStatus('Nenhum campo detectado no formulário.', 'warning');
        return;
      }
      
      // Mostra preview
      const preview = await this.getPreview(matches, profile);
      this.showPreview(preview, matches, profile);
      
    } catch (error) {
      console.error('Erro ao preencher formulário:', error);
      this.showStatus('Erro ao preencher formulário: ' + error.message, 'error');
    }
  }
  
  /**
   * Detecta campos
   */
  async handleDetectFields() {
    this.showStatus('Detectando campos...', 'info');
    
    try {
      const matches = await this.detectFields();
      
      if (!matches || matches.length === 0) {
        this.showStatus('Nenhum campo detectado no formulário.', 'warning');
        return;
      }
      
      this.showStatus(`Detectados ${matches.length} campo(s) no formulário.`, 'success');
      
      // Mostra preview dos campos detectados
      const preview = matches.map(m => ({
        fieldType: m.fieldType,
        element: {
          id: m.element.id,
          name: m.element.name,
          placeholder: m.element.placeholder
        },
        score: m.score
      }));
      
      this.showPreview(preview);
      
    } catch (error) {
      console.error('Erro ao detectar campos:', error);
      this.showStatus('Erro ao detectar campos: ' + error.message, 'error');
    }
  }
  
  /**
   * Abre página de configurações
   */
  handleOpenConfig() {
    chrome.runtime.sendMessage({
      type: 'OPEN_OPTIONS_PAGE'
    });
  }
  
  /**
   * Mostra perfil da empresa
   */
  async handleShowProfile() {
    try {
      const profile = await this.getCompanyProfile();
      
      if (!profile) {
        this.showStatus('Perfil da empresa não configurado.', 'warning');
        return;
      }
      
      this.showProfile(profile);
      
    } catch (error) {
      console.error('Erro ao carregar perfil:', error);
      this.showStatus('Erro ao carregar perfil: ' + error.message, 'error');
    }
  }
  
  /**
   * Detecta campos usando Form Detector
   */
  async detectFields() {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({
        type: 'DETECT_FIELDS'
      }, (response) => {
        if (response && response.success) {
          resolve(response.matches || []);
        } else {
          resolve([]);
        }
      });
    });
  }
  
  /**
   * Obtém preview do preenchimento
   */
  async getPreview(matches, profile) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({
        type: 'GET_AUTOFILL_PREVIEW',
        matches,
        profile
      }, (response) => {
        if (response && response.success) {
          resolve(response.preview || []);
        } else {
          resolve([]);
        }
      });
    });
  }
  
  /**
   * Obtém perfil da empresa
   */
  async getCompanyProfile() {
    return new Promise((resolve) => {
      chrome.storage.local.get(['companyProfile'], (result) => {
        resolve(result.companyProfile || null);
      });
    });
  }
  
  /**
   * Mostra preview
   */
  showPreview(preview, matches = null, profile = null) {
    const previewEl = this.popup.querySelector('#licitaia-autofill-preview');
    const tilesEl = this.popup.querySelector('.licitaia-tiles-grid');
    const profileEl = this.popup.querySelector('#licitaia-autofill-profile');
    
    if (tilesEl) tilesEl.style.display = 'none';
    if (profileEl) profileEl.style.display = 'none';
    
    if (!previewEl) return;
    
    previewEl.style.display = 'block';
    previewEl.innerHTML = `
      <div class="licitaia-preview-section">
        <h4 class="licitaia-preview-title">Preview do Preenchimento</h4>
        <ul class="licitaia-preview-list">
          ${preview.map(item => `
            <li class="licitaia-preview-item">
              <span class="licitaia-preview-item-label">${this.getFieldLabel(item.fieldType)}:</span>
              <span class="licitaia-preview-item-value">${item.value || item.element?.name || 'N/A'}</span>
            </li>
          `).join('')}
        </ul>
        ${matches && profile ? `
          <div class="licitaia-preview-actions">
            <button class="licitaia-btn licitaia-btn-secondary" id="licitaia-preview-cancel">Cancelar</button>
            <button class="licitaia-btn licitaia-btn-primary" id="licitaia-preview-confirm">Confirmar e Preencher</button>
          </div>
        ` : `
          <div class="licitaia-preview-actions">
            <button class="licitaia-btn licitaia-btn-primary" id="licitaia-preview-back">Voltar</button>
          </div>
        `}
      </div>
    `;
    
    // Event listeners
    const cancelBtn = previewEl.querySelector('#licitaia-preview-cancel');
    const confirmBtn = previewEl.querySelector('#licitaia-preview-confirm');
    const backBtn = previewEl.querySelector('#licitaia-preview-back');
    
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        this.hidePreview();
      });
    }
    
    if (confirmBtn && matches && profile) {
      confirmBtn.addEventListener('click', async () => {
        await this.confirmFill(matches, profile);
      });
    }
    
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        this.hidePreview();
      });
    }
  }
  
  /**
   * Confirma e preenche formulário
   */
  async confirmFill(matches, profile) {
    this.showStatus('Preenchendo formulário...', 'info');
    
    try {
      chrome.runtime.sendMessage({
        type: 'AUTOFILL_FORM',
        matches,
        profile
      }, (response) => {
        if (response && response.success) {
          this.showStatus(`Formulário preenchido! ${response.result.filled} campo(s) preenchido(s).`, 'success');
          this.hidePreview();
          
          // Esconde popup após alguns segundos
          setTimeout(() => {
            this.hide();
          }, 2000);
        } else {
          this.showStatus('Erro ao preencher formulário: ' + (response?.error || 'Erro desconhecido'), 'error');
        }
      });
    } catch (error) {
      console.error('Erro ao confirmar preenchimento:', error);
      this.showStatus('Erro ao preencher formulário: ' + error.message, 'error');
    }
  }
  
  /**
   * Esconde preview
   */
  hidePreview() {
    const previewEl = this.popup.querySelector('#licitaia-autofill-preview');
    const tilesEl = this.popup.querySelector('.licitaia-tiles-grid');
    
    if (previewEl) previewEl.style.display = 'none';
    if (tilesEl) tilesEl.style.display = 'grid';
  }
  
  /**
   * Mostra perfil
   */
  showProfile(profile) {
    const profileEl = this.popup.querySelector('#licitaia-autofill-profile');
    const tilesEl = this.popup.querySelector('.licitaia-tiles-grid');
    const previewEl = this.popup.querySelector('#licitaia-autofill-preview');
    
    if (tilesEl) tilesEl.style.display = 'none';
    if (previewEl) previewEl.style.display = 'none';
    
    if (!profileEl) return;
    
    profileEl.style.display = 'block';
    profileEl.innerHTML = `
      <div class="licitaia-profile-view">
        <div class="licitaia-profile-section">
          <div class="licitaia-profile-section-title">Informações Básicas</div>
          <div class="licitaia-profile-item"><span class="licitaia-profile-item-label">CNPJ:</span>${profile.cnpj || '-'}</div>
          <div class="licitaia-profile-item"><span class="licitaia-profile-item-label">Razão Social:</span>${profile.razaoSocial || '-'}</div>
          <div class="licitaia-profile-item"><span class="licitaia-profile-item-label">Nome Fantasia:</span>${profile.nomeFantasia || '-'}</div>
        </div>
        <div class="licitaia-profile-section">
          <div class="licitaia-profile-section-title">Endereço</div>
          <div class="licitaia-profile-item">${profile.endereco?.logradouro || ''} ${profile.endereco?.numero || ''}</div>
          <div class="licitaia-profile-item">${profile.endereco?.bairro || ''} - ${profile.endereco?.cidade || ''}/${profile.endereco?.uf || ''}</div>
          <div class="licitaia-profile-item">CEP: ${profile.endereco?.cep || '-'}</div>
        </div>
        <div class="licitaia-profile-section">
          <div class="licitaia-profile-section-title">Responsável Legal</div>
          <div class="licitaia-profile-item"><span class="licitaia-profile-item-label">Nome:</span>${profile.responsavelLegal?.nome || '-'}</div>
          <div class="licitaia-profile-item"><span class="licitaia-profile-item-label">CPF:</span>${profile.responsavelLegal?.cpf || '-'}</div>
          <div class="licitaia-profile-item"><span class="licitaia-profile-item-label">Cargo:</span>${profile.responsavelLegal?.cargo || '-'}</div>
        </div>
        <div class="licitaia-profile-section">
          <div class="licitaia-profile-section-title">Contato</div>
          <div class="licitaia-profile-item"><span class="licitaia-profile-item-label">Email:</span>${profile.contato?.email || '-'}</div>
          <div class="licitaia-profile-item"><span class="licitaia-profile-item-label">Telefone:</span>${profile.contato?.telefone || '-'}</div>
        </div>
        <div class="licitaia-preview-actions">
          <button class="licitaia-btn licitaia-btn-primary" id="licitaia-profile-back">Voltar</button>
        </div>
      </div>
    `;
    
    const backBtn = profileEl.querySelector('#licitaia-profile-back');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        this.hideProfile();
      });
    }
  }
  
  /**
   * Esconde perfil
   */
  hideProfile() {
    const profileEl = this.popup.querySelector('#licitaia-autofill-profile');
    const tilesEl = this.popup.querySelector('.licitaia-tiles-grid');
    
    if (profileEl) profileEl.style.display = 'none';
    if (tilesEl) tilesEl.style.display = 'grid';
  }
  
  /**
   * Mostra status
   */
  showStatus(message, type = 'info') {
    const statusEl = this.popup.querySelector('#licitaia-autofill-status');
    if (!statusEl) return;
    
    statusEl.className = `licitaia-status ${type}`;
    statusEl.textContent = message;
    statusEl.style.display = 'block';
    
    // Auto-hide após alguns segundos (exceto erros)
    if (type !== 'error') {
      setTimeout(() => {
        statusEl.style.display = 'none';
      }, 3000);
    }
  }
  
  /**
   * Obtém label do campo
   */
  getFieldLabel(fieldType) {
    const labels = {
      cnpj: 'CNPJ',
      razaoSocial: 'Razão Social',
      nomeFantasia: 'Nome Fantasia',
      logradouro: 'Logradouro',
      numero: 'Número',
      complemento: 'Complemento',
      bairro: 'Bairro',
      cidade: 'Cidade',
      uf: 'UF',
      cep: 'CEP',
      responsavelNome: 'Responsável',
      responsavelCpf: 'CPF Responsável',
      responsavelCargo: 'Cargo',
      email: 'Email',
      telefone: 'Telefone'
    };
    
    return labels[fieldType] || fieldType;
  }
  
  /**
   * Inicia drag
   */
  startDrag(e) {
    this.isDragging = true;
    const rect = this.popup.getBoundingClientRect();
    this.dragOffset = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }
  
  /**
   * Durante drag
   */
  onDrag(e) {
    if (!this.isDragging) return;
    
    this.popup.style.left = (e.clientX - this.dragOffset.x) + 'px';
    this.popup.style.top = (e.clientY - this.dragOffset.y) + 'px';
    this.popup.style.right = 'auto';
  }
  
  /**
   * Para drag
   */
  stopDrag() {
    this.isDragging = false;
  }
  
  /**
   * Alterna minimizar
   */
  toggleMinimize() {
    this.isMinimized = !this.isMinimized;
    this.popup.classList.toggle('minimized', this.isMinimized);
  }
  
  /**
   * Mostra popup
   */
  show() {
    if (!this.popup) return;
    this.popup.classList.add('visible');
  }
  
  /**
   * Esconde popup
   */
  hide() {
    if (!this.popup) return;
    this.popup.classList.remove('visible');
    this.hidePreview();
    this.hideProfile();
  }
}

// Inicializa popup quando o script carrega
let autofillPopup = null;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    autofillPopup = new AutofillPopup();
  });
} else {
  autofillPopup = new AutofillPopup();
}

// Exporta para uso global
if (typeof window !== 'undefined') {
  window.AutofillPopup = AutofillPopup;
  window.autofillPopup = autofillPopup;
}
