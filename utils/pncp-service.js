/**
 * Serviço para comunicação com a API do PNCP (Portal Nacional de Contratações Públicas)
 * 
 * Baseado no Manual PNCP API Consultas – Versão 1.0
 * Base URL: https://pncp.gov.br/api/consulta
 */

/**
 * Interface de filtros para busca de contratações no PNCP
 * @typedef {Object} ContratacaoFiltro
 * @property {string|Date} dataInicial - Data inicial no formato AAAAMMDD ou Date (OBRIGATÓRIO)
 * @property {string|Date} dataFinal - Data final no formato AAAAMMDD ou Date (OBRIGATÓRIO)
 * @property {number} codigoModalidadeContratacao - Código da modalidade de contratação (OBRIGATÓRIO)
 * @property {number} pagina - Número da página (OBRIGATÓRIO, padrão: 1)
 * @property {number} [tamanhoPagina] - Tamanho da página (opcional, padrão: 50, máximo: 500)
 * @property {number} [codigoModoDisputa] - Código do modo de disputa (opcional)
 * @property {string} [uf] - Sigla da UF (opcional, ex: "MG", "SP")
 * @property {string|number} [codigoMunicipioIbge] - Código IBGE do município (opcional)
 * @property {string} [cnpj] - CNPJ do órgão/entidade (opcional, aceita formatado)
 * @property {string|number} [codigoUnidadeAdministrativa] - Código da unidade administrativa (opcional)
 * @property {number} [idUsuario] - ID do usuário do sistema publicador (opcional)
 */

// Importar dependências (se disponíveis)
let storageManager;
let generateHash;

// Carregar dependências dinamicamente
if (typeof chrome !== 'undefined' && chrome.storage) {
  // No contexto da extensão, carregar via import dinâmico ou global
  if (typeof storageManager === 'undefined') {
    // Tentar carregar do contexto global ou usar diretamente
    try {
      // Se estiver em um contexto que suporta import, usar
      // Caso contrário, será injetado via script tag
    } catch (e) {
      // Fallback: usar chrome.storage diretamente
    }
  }
}

/**
 * Classe para gerenciar comunicação com a API PNCP
 */
class PNCPService {
  constructor() {
    this.baseURL = 'https://pncp.gov.br/api/consulta';
    this.timeout = 30000; // 30 segundos
    this.maxRetries = 3;
    this.retryDelay = 2000; // 2 segundos
  }

  /**
   * Gera hash simples de um objeto para usar como chave de cache
   * @param {Object} obj - Objeto a ser hasheado
   * @returns {string} Hash simples
   */
  _generateSimpleHash(obj) {
    const str = JSON.stringify(obj);
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * Gera chave de cache baseada nos filtros e página
   * @param {Object} filters - Filtros da busca
   * @param {number} page - Número da página
   * @returns {string} Chave de cache
   */
  _getCacheKey(filters, page) {
    const cacheObj = { ...filters, page };
    const hash = this._generateSimpleHash(cacheObj);
    return `pncp:${hash}:${page}`;
  }

  /**
   * Obtém item do cache
   * @param {string} key - Chave do cache
   * @returns {Promise<*|null>}
   */
  async _getCache(key) {
    try {
      // Tentar usar storageManager do contexto global
      const sm = typeof storageManager !== 'undefined' ? storageManager : (typeof window !== 'undefined' ? window.storageManager : null);
      if (sm && sm.getCache) {
        return await sm.getCache(key);
      }
      // Fallback: usar chrome.storage diretamente
      const result = await chrome.storage.local.get([`cache:${key}`]);
      const item = result[`cache:${key}`];
      if (!item) return null;
      if (Date.now() > item.expires) {
        await chrome.storage.local.remove([`cache:${key}`]);
        return null;
      }
      return item.value;
    } catch (error) {
      console.error('Erro ao obter cache:', error);
      return null;
    }
  }

  /**
   * Salva item no cache
   * @param {string} key - Chave do cache
   * @param {*} value - Valor a ser armazenado
   * @param {number} ttl - Time to live em milissegundos (padrão: 24 horas)
   */
  async _saveCache(key, value, ttl = 86400000) {
    try {
      // Tentar usar storageManager do contexto global
      const sm = typeof storageManager !== 'undefined' ? storageManager : (typeof window !== 'undefined' ? window.storageManager : null);
      if (sm && sm.saveCache) {
        return await sm.saveCache(key, value, ttl);
      }
      // Fallback: usar chrome.storage diretamente
      const item = {
        value,
        expires: Date.now() + ttl
      };
      return await chrome.storage.local.set({ [`cache:${key}`]: item });
    } catch (error) {
      console.error('Erro ao salvar cache:', error);
    }
  }

  /**
   * Faz requisição com retry e timeout
   * @param {string} url - URL completa
   * @param {Object} options - Opções da requisição
   * @param {number} retryCount - Contador de tentativas
   * @returns {Promise<Response>}
   */
  async _fetchWithRetry(url, options = {}, retryCount = 0) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      // Se for erro 429 (Rate Limit) ou 500, tentar novamente
      if ((response.status === 429 || response.status >= 500) && retryCount < this.maxRetries) {
        await new Promise(resolve => setTimeout(resolve, this.retryDelay));
        return this._fetchWithRetry(url, options, retryCount + 1);
      }

      return response;
    } catch (error) {
      clearTimeout(timeoutId);

      // Se for timeout ou erro de rede, tentar novamente
      if (retryCount < this.maxRetries && (error.name === 'AbortError' || error.message.includes('network'))) {
        await new Promise(resolve => setTimeout(resolve, this.retryDelay));
        return this._fetchWithRetry(url, options, retryCount + 1);
      }

      throw error;
    }
  }

  /**
   * Formata data para formato AAAAMMDD
   * @param {Date|string} date - Data a ser formatada
   * @returns {string} Data formatada
   */
  _formatDate(date) {
    if (!date) return null;
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}${month}${day}`;
  }

  /**
   * Monta os parâmetros de query string a partir dos filtros
   * Remove valores undefined, null ou vazios automaticamente
   * @param {ContratacaoFiltro} filters - Filtros da busca
   * @param {number} page - Número da página
   * @param {number} tamanhoPagina - Tamanho da página (padrão: 50, máx: 500)
   * @returns {Object} Objeto com parâmetros limpos para query string
   */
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
      // Aceita string ou number, converte para string
      params.codigoMunicipioIbge = String(filters.codigoMunicipioIbge);
    }
    
    // Filtros opcionais - Órgão / Unidade administrativa
    if (filters.cnpj) {
      // Remove formatação do CNPJ (pontos, barras, hífens)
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

  /**
   * Constrói URL com parâmetros de query
   * @param {string} endpoint - Endpoint da API
   * @param {Object} params - Parâmetros da query (já limpos)
   * @returns {string} URL completa
   */
  _buildURL(endpoint, params) {
    const url = new URL(`${this.baseURL}${endpoint}`);
    Object.keys(params).forEach(key => {
      url.searchParams.append(key, params[key]);
    });
    return url.toString();
  }

  /**
   * Busca contratações publicadas no PNCP
   * 
   * Endpoint: GET /v1/contratacoes/publicacao
   * 
   * @param {ContratacaoFiltro} filters - Filtros da busca
   * @param {number} [page=1] - Número da página
   * @param {number} [tamanhoPagina=50] - Tamanho da página (máximo: 500)
   * @returns {Promise<Object>} Resposta da API com estrutura:
   *   - data: Array de contratações
   *   - totalRegistros: Total de registros encontrados
   *   - totalPaginas: Total de páginas
   *   - numeroPagina: Página atual
   *   - paginasRestantes: Páginas restantes
   */
  async searchContratacoes(filters, page = 1, tamanhoPagina = 50) {
    // Validar parâmetros obrigatórios
    if (!filters.dataInicial || !filters.dataFinal || !filters.codigoModalidadeContratacao) {
      throw new Error('Parâmetros obrigatórios: dataInicial, dataFinal, codigoModalidadeContratacao');
    }

    // Validar tamanhoPagina
    if (tamanhoPagina > 500) {
      console.warn('tamanhoPagina excede o máximo de 500, usando 500');
      tamanhoPagina = 500;
    }

    // Verificar cache primeiro
    const cacheKey = this._getCacheKey(filters, page);
    const cached = await this._getCache(cacheKey);
    if (cached) {
      return cached;
    }

    // Montar parâmetros usando função centralizada
    const params = this._buildQueryParams(filters, page, tamanhoPagina);

    // Construir URL
    const url = this._buildURL('/v1/contratacoes/publicacao', params);

    try {
      // Fazer requisição
      const response = await this._fetchWithRetry(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText || response.statusText}`);
      }

      const data = await response.json();

      // Normalizar resposta - API retorna 'data', não 'dados'
      const result = {
        totalRegistros: data.totalRegistros || 0,
        totalPaginas: data.totalPaginas || 0,
        numeroPagina: data.numeroPagina || page,
        paginasRestantes: data.paginasRestantes || 0,
        data: data.data || data.dados || [] // Suporta ambos os formatos
      };

      // Salvar no cache
      await this._saveCache(cacheKey, result);

      return result;
    } catch (error) {
      console.error('Erro ao buscar contratações:', error);
      throw error;
    }
  }

  /**
   * Busca propostas abertas no PNCP
   * 
   * Endpoint: GET /v1/contratacoes/proposta
   * 
   * @param {ContratacaoFiltro} filters - Filtros da busca (mesmos parâmetros de searchContratacoes)
   * @param {number} [page=1] - Número da página
   * @param {number} [tamanhoPagina=50] - Tamanho da página (máximo: 500)
   * @returns {Promise<Object>} Resposta da API
   */
  async searchPropostas(filters, page = 1, tamanhoPagina = 50) {
    // Validar parâmetros obrigatórios
    if (!filters.dataInicial || !filters.dataFinal || !filters.codigoModalidadeContratacao) {
      throw new Error('Parâmetros obrigatórios: dataInicial, dataFinal, codigoModalidadeContratacao');
    }

    // Validar tamanhoPagina
    if (tamanhoPagina > 500) {
      console.warn('tamanhoPagina excede o máximo de 500, usando 500');
      tamanhoPagina = 500;
    }

    // Verificar cache primeiro
    const cacheKey = this._getCacheKey({ ...filters, tipo: 'propostas' }, page);
    const cached = await this._getCache(cacheKey);
    if (cached) {
      return cached;
    }

    // Montar parâmetros usando função centralizada
    const params = this._buildQueryParams(filters, page, tamanhoPagina);

    // Construir URL
    const url = this._buildURL('/v1/contratacoes/proposta', params);

    try {
      // Fazer requisição
      const response = await this._fetchWithRetry(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText || response.statusText}`);
      }

      const data = await response.json();

      // Normalizar resposta - API retorna 'data', não 'dados'
      const result = {
        totalRegistros: data.totalRegistros || 0,
        totalPaginas: data.totalPaginas || 0,
        numeroPagina: data.numeroPagina || page,
        paginasRestantes: data.paginasRestantes || 0,
        data: data.data || data.dados || [] // Suporta ambos os formatos
      };

      // Salvar no cache
      await this._saveCache(cacheKey, result);

      return result;
    } catch (error) {
      console.error('Erro ao buscar propostas:', error);
      throw error;
    }
  }
}

// Exportar instância singleton
let pncpService;
try {
  pncpService = new PNCPService();
} catch (e) {
  throw e;
}

// Expor imediatamente em múltiplos escopos para garantir disponibilidade
if (typeof window !== 'undefined') {
  window.pncpService = pncpService;
}

// Expor também como variável global (para contexto de extensão)
if (typeof globalThis !== 'undefined') {
  globalThis.pncpService = pncpService;
}

// Expor também diretamente (para contexto de script)
try {
  // Em contexto de extensão Chrome, pode não ter 'var' global, então usamos window
  if (typeof window !== 'undefined') {
    // Já exposto acima
  }
} catch (e) {
  // Erro silencioso
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = pncpService;
}

// Log para debug (remover em produção se necessário)
if (typeof console !== 'undefined' && console.log) {
  console.log('PNCP Service inicializado e disponível em:', {
    window: typeof window !== 'undefined' && window.pncpService ? 'sim' : 'não',
    globalThis: typeof globalThis !== 'undefined' && globalThis.pncpService ? 'sim' : 'não'
  });
}

