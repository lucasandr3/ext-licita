/**
 * Service Worker - LicitaIA
 * Gerencia comunicação com API, cache e mensagens
 */

// Estado global
let apiClient = null;
let storageManager = null;
let isInitialized = false;

// URL da API fixa no código
const API_BASE_URL = 'https://n8n-webhook.gestgo.com.br/webhook';

// Inicialização imediata
initializeExtension();

// Inicialização no install
chrome.runtime.onInstalled.addListener(() => {
  initializeExtension();
});

// Listener para clique no ícone da extensão
// Nota: Quando default_popup está definido no manifest, este listener não é disparado
// Mantido para compatibilidade caso o popup seja removido do manifest
chrome.action.onClicked.addListener(async (tab) => {
  // Abre janela popup centralizada (fallback se popup não estiver definido)
  await openCenteredPopup();
});

// Listener de mensagens dos content scripts e popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // Garante inicialização antes de processar mensagens
  if (!isInitialized) {
    initializeExtension().then(() => {
      handleMessage(request, sender, sendResponse);
    });
  } else {
    handleMessage(request, sender, sendResponse);
  }
  return true; // Mantém canal aberto para resposta assíncrona
});

/**
 * Inicializa a extensão
 */
async function initializeExtension() {
  try {
    // Inicializa gerenciador de storage (implementação inline)
    storageManager = {
      getApiUrl: async () => {
        // URL fixa no código
        return API_BASE_URL;
      },
      getAuthToken: async () => {
        const result = await chrome.storage.local.get(['authToken']);
        return result.authToken;
      },
      isLicenseValid: async () => {
        const result = await chrome.storage.local.get(['licenseValid', 'licenseExpires']);
        if (!result.licenseValid) return false;
        
        // Verifica se a licença não expirou
        if (result.licenseExpires) {
          const expiresDate = new Date(result.licenseExpires);
          if (expiresDate < new Date()) {
            return false; // Licença expirada
          }
        }
        
        return true;
      },
      saveCache: async (key, value, ttl) => {
        const item = { value, expires: Date.now() + (ttl || 86400000) };
        return chrome.storage.local.set({ [`cache:${key}`]: item });
      },
      getCache: async (key) => {
        const result = await chrome.storage.local.get([`cache:${key}`]);
        const item = result[`cache:${key}`];
        if (!item || Date.now() > item.expires) return null;
        return item.value;
      }
    };
    
    // Inicializa cliente API (implementação inline)
    apiClient = {
      baseURL: null,
      initialize: async () => {
        const url = await storageManager.getApiUrl();
        this.baseURL = url;
      },
      request: async (endpoint, options) => {
        // Verifica se a licença é válida
        const isLicenseValid = await storageManager.isLicenseValid();
        if (!isLicenseValid) {
          throw new Error('Licença não ativada ou expirada. Ative sua licença em Configurações.');
        }
        
        const baseURL = await storageManager.getApiUrl();
        const token = await storageManager.getAuthToken();
        
        if (!baseURL) {
          throw new Error('URL da API não configurada.');
        }
        
        // Normaliza a URL base (remove barra final se existir)
        let normalizedBase = baseURL.trim();
        if (normalizedBase.endsWith('/')) {
          normalizedBase = normalizedBase.slice(0, -1);
        }
        
        // Normaliza o endpoint (adiciona barra inicial se não existir)
        let normalizedEndpoint = endpoint.trim();
        if (!normalizedEndpoint.startsWith('/')) {
          normalizedEndpoint = '/' + normalizedEndpoint;
        }
        
        // Remove duplicação: se a URL base já contém o endpoint, não adiciona novamente
        // Exemplo: se baseURL = "https://exemplo.com/webhook/api/edital/analyze" 
        // e endpoint = "/api/edital/analyze", usa apenas a baseURL
        
        // Verifica se a URL base já contém o endpoint completo
        const endpointPath = normalizedEndpoint.replace(/^\/+/, ''); // Remove barras iniciais
        const basePath = normalizedBase.replace(/^https?:\/\/[^\/]+/, ''); // Remove protocolo e domínio
        
        if (normalizedBase.endsWith(normalizedEndpoint)) {
          // URL base termina exatamente com o endpoint
          console.warn('⚠️ URL base já contém o endpoint. Usando URL base diretamente.');
          var url = normalizedBase;
        } else if (basePath.includes(endpointPath) && basePath.endsWith(endpointPath)) {
          // URL base contém o endpoint em algum lugar e termina com ele
          console.warn('⚠️ URL base já contém o path do endpoint. Usando URL base diretamente.');
          var url = normalizedBase;
        } else {
          // Concatena normalmente
          var url = normalizedBase + normalizedEndpoint;
        }
        
        console.log('✅ URL final construída:', url);
        const bodyJson = options.body && typeof options.body === 'object' 
          ? JSON.stringify(options.body) 
          : options.body;
        
        const config = {
          method: 'POST',
          ...options,
          headers: {
            'Content-Type': 'application/json',
            ...(token && { 'Authorization': `Bearer ${token}` }),
            ...options.headers
          },
          body: bodyJson
        };
        
        // Log da requisição (sem o texto completo para não poluir o log)
        console.log('=== REQUISIÇÃO PARA N8N ===');
        console.log('URL:', url);
        console.log('Method:', config.method);
        console.log('Has Body:', !!config.body);
        console.log('Body Size:', config.body?.length || 0);
        console.log('Has Auth:', !!token);
        console.log('Body Preview:', config.body ? config.body.substring(0, 200) + '...' : 'null');
        console.log('Headers:', config.headers);
        
        try {
          const response = await fetch(url, config);
          
          // Log da resposta
          console.log('=== RESPOSTA DO N8N ===');
          console.log('Status:', response.status);
          console.log('Status Text:', response.statusText);
          console.log('OK:', response.ok);
          console.log('Content-Type:', response.headers.get('content-type'));
          
          // Tenta ler o body para ver o que está vindo
          const responseText = await response.text();
          console.log('Response Body (primeiros 500 chars):', responseText.substring(0, 500));
          
          if (!response.ok) {
            console.error('=== ERRO DETECTADO ===');
            console.error('Status:', response.status);
            console.error('Status Text:', response.statusText);
            console.error('Response Body:', responseText);
            throw new Error(`HTTP ${response.status}: ${responseText || response.statusText}`);
          }
          
          // Tenta fazer parse do JSON
          try {
            const jsonData = JSON.parse(responseText);
            console.log('JSON parseado com sucesso');
            return jsonData;
          } catch (parseError) {
            console.error('Erro ao fazer parse do JSON:', parseError);
            throw new Error(`Resposta não é JSON válido: ${responseText.substring(0, 200)}`);
          }
          
        } catch (error) {
          console.error('=== ERRO NA REQUISIÇÃO ===');
          console.error('Tipo:', error.name);
          console.error('Mensagem:', error.message);
          console.error('Stack:', error.stack);
          throw error;
        }
      },
      analyzeFile: async (fileBase64, fileName, mimeType, tipo) => {
        // Envia arquivo para n8n extrair texto
        const requestBody = {
          arquivo: fileBase64,
          fileName: fileName,
          mimeType: mimeType,
          tipo: tipo.toUpperCase()
        };
        
        console.log('Enviando arquivo para n8n:', {
          endpoint: '/api/edital/analyze',
          fileName: fileName,
          tipo: tipo,
          fileSize: fileBase64.length
        });
        
        return apiClient.request('/api/edital/analyze', {
          body: requestBody
        });
      },
      analyzeEdital: async (content, hash, question, metadata) => {
        // Mapeia campos para o formato esperado pelo n8n
        const tipo = metadata?.type || 'HTML';
        const texto = content || '';
        
        // Validação básica
        if (!texto || texto.trim().length === 0) {
          throw new Error('Conteúdo do edital está vazio. Verifique se o edital foi detectado corretamente.');
        }
        
        if (!['PDF', 'HTML', 'WORD'].includes(tipo.toUpperCase())) {
          throw new Error(`Tipo de edital inválido: ${tipo}. Deve ser PDF, HTML ou WORD.`);
        }
        
        const requestBody = {
          texto: texto,
          tipo: tipo.toUpperCase(),
          pergunta: question || null,
          provider: metadata?.provider || null
        };
        
        // Log para debug
        console.log('Enviando requisição para n8n:', {
          endpoint: '/api/edital/analyze',
          hasTexto: !!requestBody.texto,
          textLength: requestBody.texto?.length || 0,
          tipo: requestBody.tipo,
          hasPergunta: !!requestBody.pergunta
        });
        
        return apiClient.request('/api/edital/analyze', {
          body: requestBody
        });
      },
      askQuestion: async (hash, question) => {
        return apiClient.request('/api/edital/question', {
          body: { hash, question }
        });
      },
      listEditais: async () => {
        const baseURL = await storageManager.getApiUrl();
        const token = await storageManager.getAuthToken();
        
        if (!baseURL) {
          throw new Error('URL da API não configurada.');
        }
        
        // Normaliza a URL base
        let normalizedBase = baseURL.trim();
        if (normalizedBase.endsWith('/')) {
          normalizedBase = normalizedBase.slice(0, -1);
        }
        
        // Remove /api/edital/analyze ou /api/edital/question se existir
        normalizedBase = normalizedBase.replace(/\/api\/edital\/(analyze|question)$/, '');
        
        // Constrói URL: se já contém /api/edital/, substitui pelo /list; senão, adiciona /api/edital/list
        let url;
        if (normalizedBase.includes('/api/edital/')) {
          url = normalizedBase.replace(/\/api\/edital\/.*$/, '/api/edital/list');
        } else {
          // Se não tem /api/edital/, adiciona
          url = `${normalizedBase}/api/edital/list`;
        }
        
        const config = {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...(token && { 'Authorization': `Bearer ${token}` })
          }
        };
        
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
        
        if (data.data && Array.isArray(data.data)) {
          return data.data;
        }
        
        return [data];
      }
    };
    
    await apiClient.initialize();
    isInitialized = true;
    console.log('LicitaIA inicializado');
  } catch (error) {
    console.error('Erro ao inicializar extensão:', error);
    isInitialized = false;
  }
}

/**
 * Processa mensagens recebidas
 */
async function handleMessage(request, sender, sendResponse) {
  try {
    // Verifica licença para operações que requerem API
    const requiresLicense = ['ANALYZE_EDITAL', 'ANALYZE_FILE', 'ASK_QUESTION', 'LIST_EDITAIS', 'SEARCH_PRICES'];
    if (requiresLicense.includes(request.type)) {
      const isLicenseValid = await storageManager.isLicenseValid();
      if (!isLicenseValid) {
        sendResponse({ 
          success: false, 
          error: 'Licença não ativada ou expirada. Ative sua licença em Configurações.' 
        });
        return;
      }
    }
    
    switch (request.type) {
      case 'ANALYZE_EDITAL':
        const analysisResult = await analyzeEdital(request.data);
        sendResponse({ success: true, data: analysisResult });
        break;
        
      case 'ANALYZE_FILE':
        const fileResult = await analyzeFile(request.data);
        sendResponse({ success: true, data: fileResult });
        break;
        
      case 'ANALYZE_PDF_FILE':
        // Mantido para compatibilidade, mas agora usa ANALYZE_FILE
        sendResponse({ success: false, error: 'Use ANALYZE_FILE ao invés de ANALYZE_PDF_FILE' });
        break;
        
      case 'ASK_QUESTION':
        const questionResult = await askQuestion(request.data);
        sendResponse({ success: true, data: questionResult });
        break;
        
      case 'LIST_EDITAIS':
        const listResult = await apiClient.listEditais();
        sendResponse({ success: true, data: listResult });
        break;
        
      case 'SEARCH_PRICES':
        const pricesResult = await searchPrices(request.data);
        sendResponse({ success: true, data: pricesResult });
        break;
        
      case 'LICENSE_UPDATED':
        // Recarrega status da licença
        isInitialized = false;
        await initializeExtension();
        sendResponse({ success: true });
        break;
        
      case 'GET_EDITAL_STATUS':
        const status = await getEditalStatus(sender.tab?.id);
        sendResponse({ success: true, data: status });
        break;
        
      case 'EDITAL_DETECTED':
        // Notifica que edital foi detectado
        await notifyEditalDetected(request.data);
        sendResponse({ success: true });
        break;
        
      case 'DETECT_FIELDS':
        // Encaminha para content script detectar campos
        const tab = sender.tab;
        if (tab && tab.id) {
          chrome.tabs.sendMessage(tab.id, { type: 'DETECT_FIELDS' }, (response) => {
            if (chrome.runtime.lastError) {
              sendResponse({ success: false, error: chrome.runtime.lastError.message });
            } else {
              sendResponse(response || { success: false, error: 'Nenhuma resposta do content script' });
            }
          });
          return true; // Mantém canal aberto
        } else {
          sendResponse({ success: false, error: 'Tab não encontrada' });
        }
        break;
        
      case 'GET_AUTOFILL_PREVIEW':
        // Obtém preview do preenchimento
        const previewTab = sender.tab;
        if (previewTab && previewTab.id) {
          chrome.tabs.sendMessage(previewTab.id, { 
            type: 'GET_AUTOFILL_PREVIEW',
            matches: request.matches,
            profile: request.profile
          }, (response) => {
            if (chrome.runtime.lastError) {
              sendResponse({ success: false, error: chrome.runtime.lastError.message });
            } else {
              sendResponse(response || { success: false, error: 'Nenhuma resposta do content script' });
            }
          });
          return true;
        } else {
          sendResponse({ success: false, error: 'Tab não encontrada' });
        }
        break;
        
      case 'AUTOFILL_FORM':
        // Preenche formulário
        const fillTab = sender.tab;
        if (fillTab && fillTab.id) {
          chrome.tabs.sendMessage(fillTab.id, { 
            type: 'AUTOFILL_FORM',
            matches: request.matches,
            profile: request.profile
          }, (response) => {
            if (chrome.runtime.lastError) {
              sendResponse({ success: false, error: chrome.runtime.lastError.message });
            } else {
              sendResponse(response || { success: false, error: 'Nenhuma resposta do content script' });
            }
          });
          return true;
        } else {
          sendResponse({ success: false, error: 'Tab não encontrada' });
        }
        break;
        
      case 'OPEN_OPTIONS_PAGE':
        // Abre página de opções
        chrome.runtime.openOptionsPage();
        sendResponse({ success: true });
        break;
        
      case 'SHOW_AUTOFILL_POPUP':
        // Mostra popup de autofill
        const popupTab = sender.tab;
        if (popupTab && popupTab.id) {
          chrome.tabs.sendMessage(popupTab.id, { type: 'SHOW_AUTOFILL_POPUP' });
          sendResponse({ success: true });
        } else {
          sendResponse({ success: false, error: 'Tab não encontrada' });
        }
        break;
        
      case 'HIDE_AUTOFILL_POPUP':
        // Esconde popup de autofill
        const hideTab = sender.tab;
        if (hideTab && hideTab.id) {
          chrome.tabs.sendMessage(hideTab.id, { type: 'HIDE_AUTOFILL_POPUP' });
          sendResponse({ success: true });
        } else {
          sendResponse({ success: false, error: 'Tab não encontrada' });
        }
        break;
        
      default:
        sendResponse({ success: false, error: 'Tipo de mensagem desconhecido' });
    }
  } catch (error) {
    console.error('Erro ao processar mensagem:', error);
    sendResponse({ 
      success: false, 
      error: error.message || 'Erro desconhecido' 
    });
  }
}

/**
 * Analisa arquivo (PDF/Word) - n8n extrai o texto
 */
async function analyzeFile(data) {
  // Garante inicialização
  if (!isInitialized || !storageManager) {
    await initializeExtension();
  }
  
  const { file, fileName, mimeType, tipo } = data;
  
  if (!file) {
    throw new Error('Arquivo não fornecido');
  }
  
  try {
    // Chama API para analisar arquivo (n8n vai extrair texto)
    const result = await apiClient.analyzeFile(file, fileName, mimeType, tipo);
    return result;
  } catch (error) {
    console.error('Erro ao analisar arquivo:', error);
    throw error;
  }
}

/**
 * Analisa edital
 */
async function analyzeEdital(data) {
  // Garante inicialização
  if (!isInitialized || !storageManager) {
    await initializeExtension();
  }
  
  const { content, hash, question, metadata } = data;
  
  // Validação prévia
  if (!content || content.trim().length === 0) {
    throw new Error('Conteúdo do edital está vazio. Verifique se o edital foi detectado e extraído corretamente.');
  }
  
  if (content.trim().length < 100) {
    throw new Error('Conteúdo do edital é muito curto. Verifique se o edital foi extraído completamente.');
  }
  
  // Verifica cache local primeiro
  const cacheKey = `edital:${hash}${question ? `:q:${question}` : ''}`;
  const cached = await storageManager.getCache(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }
  
  try {
    // Chama API
    const result = await apiClient.analyzeEdital(content, hash, question, metadata);
    
    // Salva no cache local (24 horas)
    if (result.success) {
      await storageManager.saveCache(cacheKey, result, 86400000);
    }
    
    return result;
  } catch (error) {
    console.error('Erro ao analisar edital:', error);
    
    // Melhora mensagem de erro
    if (error.message.includes('HTTP 500')) {
      throw new Error('Erro interno no servidor. Verifique se o n8n está configurado corretamente e se os campos estão sendo enviados no formato esperado.');
    } else if (error.message.includes('HTTP 400')) {
      throw new Error('Requisição inválida. Verifique se o conteúdo do edital foi extraído corretamente.');
    }
    
    throw error;
  }
}

/**
 * Faz pergunta sobre edital
 */
async function askQuestion(data) {
  // Garante inicialização
  if (!isInitialized || !storageManager) {
    await initializeExtension();
  }
  
  const { hash, question } = data;
  
  // Verifica cache
  const cacheKey = `edital:${hash}:q:${question}`;
  const cached = await storageManager.getCache(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }
  
  try {
    const result = await apiClient.askQuestion(hash, question);
    
    // Salva no cache
    if (result.success) {
      await storageManager.saveCache(cacheKey, result, 86400000);
    }
    
    return result;
  } catch (error) {
    console.error('Erro ao fazer pergunta:', error);
    throw error;
  }
}

/**
 * Busca preços no PNCP
 */
async function searchPrices(filters) {
  // Garante inicialização
  if (!isInitialized || !storageManager) {
    await initializeExtension();
  }
  
  const baseURL = await storageManager.getApiUrl();
  const token = await storageManager.getAuthToken();
  
  if (!baseURL) {
    throw new Error('URL da API não configurada.');
  }
  
  // Normaliza a URL base
  let normalizedBase = baseURL.trim();
  if (normalizedBase.endsWith('/')) {
    normalizedBase = normalizedBase.slice(0, -1);
  }
  
  // Remove /api/edital/analyze ou /api/edital/question se existir
  normalizedBase = normalizedBase.replace(/\/api\/edital\/(analyze|question|list)$/, '');
  
  // Constrói URL para busca de preços
  let url;
  if (normalizedBase.includes('/api/')) {
    url = normalizedBase.replace(/\/api\/.*$/, '/api/prices/search');
  } else {
    url = `${normalizedBase}/api/prices/search`;
  }
  
  const config = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` })
    },
    body: JSON.stringify(filters)
  };
  
  const response = await fetch(url, config);
  
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Erro ao buscar preços: ${response.status} - ${errorText}`);
  }
  
  return await response.json();
}

/**
 * Obtém status do edital na aba atual
 */
async function getEditalStatus(tabId) {
  if (!tabId) return { hasEdital: false };
  
  try {
    const response = await chrome.tabs.sendMessage(tabId, { 
      type: 'GET_EDITAL_INFO' 
    });
    return response || { hasEdital: false };
  } catch (error) {
    return { hasEdital: false };
  }
}

/**
 * Notifica que edital foi detectado
 */
async function notifyEditalDetected(data) {
  // Salva informações do edital detectado
  await chrome.storage.local.set({ 
    lastEdital: {
      ...data,
      detectedAt: Date.now()
    }
  });
  
  // Atualiza badge do ícone
  chrome.action.setBadgeText({ text: '1' });
  chrome.action.setBadgeBackgroundColor({ color: '#10B981' });
}

/**
 * Abre extensão em uma nova guia (como página completa)
 */
async function openCenteredPopup() {
  try {
    // Verifica se já existe uma guia aberta com a extensão
    const tabs = await chrome.tabs.query({ url: chrome.runtime.getURL('popup-window.html') });
    
    if (tabs.length > 0) {
      // Se já existe, foca na guia existente
      await chrome.tabs.update(tabs[0].id, { active: true });
      await chrome.windows.update(tabs[0].windowId, { focused: true });
      return tabs[0];
    }
    
    // Abre nova guia com a extensão
    const newTab = await chrome.tabs.create({
      url: chrome.runtime.getURL('popup-window.html'),
      active: true
    });
    
    console.log('Extensão aberta em nova guia:', newTab);
    return newTab;
  } catch (error) {
    console.error('Erro ao abrir extensão em nova guia:', error);
    // Fallback: tenta abrir como popup
    try {
      chrome.action.setPopup({ popup: 'popup/popup.html' });
    } catch (fallbackError) {
      console.error('Erro no fallback:', fallbackError);
    }
  }
}

