/**
 * Gerenciamento do Chrome Storage API
 */
class StorageManager {
  /**
   * Salva dados do usuário
   * @param {Object} data - Dados do usuário
   */
  async saveUserData(data) {
    return chrome.storage.local.set({ userData: data });
  }
  
  /**
   * Obtém dados do usuário
   * @returns {Promise<Object|null>}
   */
  async getUserData() {
    const result = await chrome.storage.local.get(['userData']);
    return result.userData || null;
  }
  
  /**
   * Salva token de autenticação
   * @param {string} token - Token JWT
   */
  async saveAuthToken(token) {
    return chrome.storage.local.set({ authToken: token });
  }
  
  /**
   * Obtém token de autenticação
   * @returns {Promise<string|null>}
   */
  async getAuthToken() {
    const result = await chrome.storage.local.get(['authToken']);
    return result.authToken || null;
  }
  
  /**
   * Salva item no cache local
   * @param {string} key - Chave do cache
   * @param {*} value - Valor a ser armazenado
   * @param {number} ttl - Time to live em milissegundos (padrão: 24 horas)
   */
  async saveCache(key, value, ttl = 86400000) {
    const item = {
      value,
      expires: Date.now() + ttl
    };
    return chrome.storage.local.set({ [`cache:${key}`]: item });
  }
  
  /**
   * Obtém item do cache local
   * @param {string} key - Chave do cache
   * @returns {Promise<*|null>}
   */
  async getCache(key) {
    const result = await chrome.storage.local.get([`cache:${key}`]);
    const item = result[`cache:${key}`];
    if (!item) return null;
    if (Date.now() > item.expires) {
      await this.deleteCache(key);
      return null;
    }
    return item.value;
  }
  
  /**
   * Remove item do cache
   * @param {string} key - Chave do cache
   */
  async deleteCache(key) {
    return chrome.storage.local.remove([`cache:${key}`]);
  }
  
  /**
   * Salva configuração da API n8n
   * @param {string} apiUrl - URL da API n8n
   */
  async saveApiUrl(apiUrl) {
    return chrome.storage.local.set({ apiUrl });
  }
  
  /**
   * Obtém URL da API n8n
   * @returns {Promise<string|null>}
   */
  async getApiUrl() {
    const result = await chrome.storage.local.get(['apiUrl']);
    return result.apiUrl || null;
  }
  
  /**
   * Salva perfil da empresa
   * @param {Object} profile - Perfil da empresa
   */
  async saveCompanyProfile(profile) {
    return chrome.storage.local.set({ companyProfile: profile });
  }
  
  /**
   * Obtém perfil da empresa
   * @returns {Promise<Object|null>}
   */
  async getCompanyProfile() {
    const result = await chrome.storage.local.get(['companyProfile']);
    return result.companyProfile || null;
  }
}

// Exportar instância singleton
const storageManager = new StorageManager();

// Expor no window para uso em outros scripts
if (typeof window !== 'undefined') {
  window.storageManager = storageManager;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = storageManager;
}

