/**
 * Cliente para comunicação com API n8n
 */

/**
 * Classe para gerenciar comunicação com a API
 */
class APIClient {
  constructor() {
    this.baseURL = null;
  }
  
  /**
   * Inicializa o cliente com URL da API
   * @param {string} baseURL - URL base da API n8n
   */
  async initialize(baseURL = null) {
    if (baseURL) {
      this.baseURL = baseURL;
      await chrome.storage.local.set({ apiUrl: baseURL });
    } else {
      const result = await chrome.storage.local.get(['apiUrl']);
      this.baseURL = result.apiUrl || null;
    }
    
    if (!this.baseURL) {
      console.warn('URL da API n8n não configurada');
    }
  }
  
  /**
   * Obtém token de autenticação do storage
   * @returns {Promise<string|null>}
   */
  async getAuthToken() {
    const result = await chrome.storage.local.get(['authToken']);
    return result.authToken || null;
  }
  
  /**
   * Faz requisição para a API
   * @param {string} endpoint - Endpoint da API
   * @param {Object} options - Opções da requisição
   * @returns {Promise<Object>}
   */
  async request(endpoint, options = {}) {
    if (!this.baseURL) {
      await this.initialize();
      if (!this.baseURL) {
        throw new Error('URL da API não configurada. Configure em options.');
      }
    }
    
    const token = await this.getAuthToken();
    const url = `${this.baseURL}${endpoint}`;
    
    const config = {
      method: 'POST',
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...options.headers
      }
    };
    
    if (options.body && typeof options.body === 'object') {
      config.body = JSON.stringify(options.body);
    }
    
    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText || response.statusText}`);
      }
      
      const data = await response.json();
      
      // Normalizar retorno: se vier como array, extrair o primeiro elemento
      // Formato novo do n8n: [{ success, cached, data, ... }]
      // Formato esperado: { success, cached, data, ... }
      if (Array.isArray(data) && data.length > 0) {
        return data[0];
      }
      
      return data;
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  }
  
  /**
   * Analisa edital
   * @param {string} content - Conteúdo do edital
   * @param {string} hash - Hash do conteúdo
   * @param {string|null} question - Pergunta opcional
   * @param {Object} metadata - Metadados adicionais
   * @returns {Promise<Object>}
   */
  async analyzeEdital(content, hash, question = null, metadata = {}) {
    return this.request('/api/edital/analyze', {
      body: {
        type: 'edital_analysis',
        content,
        hash,
        question,
        metadata: {
          url: window.location?.href || metadata.url || '',
          timestamp: new Date().toISOString(),
          ...metadata
        }
      }
    });
  }
  
  /**
   * Faz pergunta sobre um edital
   * @param {string} hash - Hash do edital
   * @param {string} question - Pergunta do usuário
   * @returns {Promise<Object>}
   */
  async askQuestion(hash, question) {
    return this.request('/api/edital/question', {
      body: {
        hash,
        question
      }
    });
  }
  
  /**
   * Lista editais já analisados
   * @returns {Promise<Array>}
   */
  async listEditais() {
    if (!this.baseURL) {
      await this.initialize();
      if (!this.baseURL) {
        throw new Error('URL da API não configurada. Configure em options.');
      }
    }
    
    const token = await this.getAuthToken();
    const url = `${this.baseURL}/api/edital/list`;
    
    const config = {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` })
      }
    };
    
    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText || response.statusText}`);
      }
      
      const data = await response.json();
      
      // Se vier como array, retorna direto; se vier como objeto com array, extrai
      if (Array.isArray(data)) {
        return data;
      }
      
      // Se vier como objeto com propriedade que é array
      if (data.data && Array.isArray(data.data)) {
        return data.data;
      }
      
      // Se vier como objeto único, retorna em array
      return [data];
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  }
}

// Exportar instância singleton
const apiClient = new APIClient();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = apiClient;
}

