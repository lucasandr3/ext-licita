/**
 * Extração de texto de páginas HTML
 * Remove menus, headers, footers, scripts e outros elementos não desejados
 */

// Seletores comuns de elementos a remover
const REMOVE_SELECTORS = [
  // Scripts e estilos
  'script',
  'style',
  'noscript',
  'iframe',
  'embed',
  'object',
  'applet',
  
  // Navegação e menus
  'nav',
  'header',
  'footer',
  '.nav',
  '.navbar',
  '.navigation',
  '.menu',
  '.sidebar',
  '.sidebar-menu',
  '[role="navigation"]',
  '[role="banner"]',
  '[role="contentinfo"]',
  
  // Anúncios e widgets
  '.ad',
  '.ads',
  '.advertisement',
  '.advert',
  '.banner',
  '.widget',
  '.social-share',
  '.share-buttons',
  '.comments',
  '.comment-section',
  
  // Elementos comuns de layout
  '.breadcrumb',
  '.breadcrumbs',
  '.pagination',
  '.tags',
  '.related-posts',
  '.related-articles',
  
  // Elementos específicos de portais
  '.topo',
  '.cabecalho',
  '.rodape',
  '.menu-principal',
  '.menu-lateral',
  '.barra-lateral'
];

// Seletores prioritários para conteúdo principal
const CONTENT_SELECTORS = [
  'main',
  'article',
  '[role="main"]',
  '.content',
  '.conteudo',
  '#content',
  '#conteudo',
  '.main-content',
  '.post-content',
  '.article-content',
  '.edital',
  '#edital',
  '.documento',
  '#documento',
  '.texto',
  '#texto'
];

/**
 * Remove elementos não desejados do DOM
 * @param {HTMLElement} element - Elemento a ser limpo
 */
function removeUnwantedElements(element) {
  // Remove por seletores
  REMOVE_SELECTORS.forEach(selector => {
    try {
      const elements = element.querySelectorAll(selector);
      elements.forEach(el => el.remove());
    } catch (e) {
      // Seletor inválido, ignora
    }
  });
  
  // Remove elementos com atributos específicos
  const unwantedByAttribute = element.querySelectorAll([
    '[data-ad]',
    '[data-ads]',
    '[data-widget]',
    '[aria-hidden="true"]'
  ].join(', '));
  unwantedByAttribute.forEach(el => el.remove());
  
  // Remove elementos muito pequenos (provavelmente ícones/decorativos)
  const allElements = element.querySelectorAll('*');
  allElements.forEach(el => {
    const style = window.getComputedStyle(el);
    const height = parseFloat(style.height);
    const width = parseFloat(style.width);
    
    // Remove elementos muito pequenos que não são texto
    if ((height < 20 && width < 20) && 
        !['SPAN', 'A', 'STRONG', 'EM', 'B', 'I', 'U'].includes(el.tagName)) {
      const textLength = (el.textContent || '').trim().length;
      if (textLength === 0) {
        el.remove();
      }
    }
  });
}

/**
 * Encontra o elemento de conteúdo principal
 * @param {Document} doc - Documento ou elemento clonado
 * @returns {HTMLElement|null} Elemento de conteúdo principal
 */
function findMainContent(doc) {
  // Tenta encontrar por seletores prioritários
  for (const selector of CONTENT_SELECTORS) {
    try {
      const element = doc.querySelector(selector);
      if (element) {
        const textLength = (element.textContent || '').trim().length;
        // Precisa ter pelo menos 500 caracteres para ser considerado conteúdo principal
        if (textLength > 500) {
          return element;
        }
      }
    } catch (e) {
      // Seletor inválido, continua
    }
  }
  
  // Se não encontrou, retorna body
  return doc.body || doc.documentElement;
}

/**
 * Limpa e normaliza texto de um elemento
 * @param {HTMLElement} element - Elemento a ser processado
 * @returns {string} Texto limpo
 */
function extractCleanText(element) {
  if (!element) return '';
  
  // Clona o elemento para não modificar o original
  const clone = element.cloneNode(true);
  
  // Remove elementos não desejados
  removeUnwantedElements(clone);
  
  // Remove elementos vazios
  const emptyElements = clone.querySelectorAll('*');
  emptyElements.forEach(el => {
    if (!el.textContent || el.textContent.trim().length === 0) {
      // Mantém elementos que podem ter significado (br, hr)
      if (!['BR', 'HR'].includes(el.tagName)) {
        el.remove();
      }
    }
  });
  
  // Extrai texto
  let text = clone.innerText || clone.textContent || '';
  
  // Remove múltiplos espaços em branco
  text = text.replace(/\s+/g, ' ');
  
  // Remove múltiplas quebras de linha
  text = text.replace(/\n{3,}/g, '\n\n');
  
  // Remove linhas muito curtas que são provavelmente ruído
  const lines = text.split('\n');
  const filteredLines = lines.filter(line => {
    const trimmed = line.trim();
    // Mantém linhas com mais de 3 caracteres ou que são números/datas
    return trimmed.length > 3 || /^\d+/.test(trimmed);
  });
  
  text = filteredLines.join('\n');
  
  return text.trim();
}

/**
 * Extrai texto de uma página HTML
 * @param {Object} options - Opções de extração
 * @param {number} options.maxLength - Comprimento máximo do texto (padrão: 200000)
 * @param {boolean} options.removeHeaders - Remove headers (padrão: true)
 * @param {boolean} options.removeFooters - Remove footers (padrão: true)
 * @param {boolean} options.removeMenus - Remove menus (padrão: true)
 * @returns {string} Texto extraído e limpo
 */
function extractTextFromHTML(options = {}) {
  const {
    maxLength = 200000,
    removeHeaders = true,
    removeFooters = true,
    removeMenus = true
  } = options;
  
  try {
    // Cria clone do documento para não modificar o original
    const clone = document.cloneNode(true);
    
    // Remove elementos não desejados baseado nas opções
    if (removeHeaders) {
      const headers = clone.querySelectorAll('header, .header, .cabecalho, .topo, [role="banner"]');
      headers.forEach(el => el.remove());
    }
    
    if (removeFooters) {
      const footers = clone.querySelectorAll('footer, .footer, .rodape, [role="contentinfo"]');
      footers.forEach(el => el.remove());
    }
    
    if (removeMenus) {
      const menus = clone.querySelectorAll('nav, .nav, .navbar, .menu, .sidebar, [role="navigation"]');
      menus.forEach(el => el.remove());
    }
    
    // Remove scripts e estilos sempre
    const scripts = clone.querySelectorAll('script, style, noscript');
    scripts.forEach(el => el.remove());
    
    // Encontra conteúdo principal
    const mainContent = findMainContent(clone);
    
    // Extrai texto limpo
    let text = extractCleanText(mainContent);
    
    // Limita tamanho
    if (text.length > maxLength) {
      text = text.substring(0, maxLength);
      text += '\n\n[Conteúdo truncado por limite de caracteres]';
    }
    
    return text;
  } catch (error) {
    console.error('Erro ao extrair texto HTML:', error);
    // Fallback: extrai texto simples do body
    const bodyText = document.body.innerText || document.body.textContent || '';
    return bodyText.substring(0, maxLength);
  }
}

/**
 * Extrai texto de um elemento HTML específico
 * @param {HTMLElement|string} elementOrSelector - Elemento ou seletor
 * @param {Object} options - Opções de extração
 * @returns {string} Texto extraído
 */
function extractTextFromElement(elementOrSelector, options = {}) {
  let element;
  
  if (typeof elementOrSelector === 'string') {
    element = document.querySelector(elementOrSelector);
  } else {
    element = elementOrSelector;
  }
  
  if (!element) {
    return '';
  }
  
  const clone = element.cloneNode(true);
  removeUnwantedElements(clone);
  return extractCleanText(clone);
}

/**
 * Verifica se uma página HTML parece ser um edital
 * @returns {boolean}
 */
function isLikelyEdital() {
  const bodyText = document.body.innerText.toLowerCase();
  const title = document.title.toLowerCase();
  const url = window.location.href.toLowerCase();
  
  const keywords = [
    'edital',
    'licitação',
    'pregão',
    'tomada de preços',
    'concorrência',
    'processo licitatório'
  ];
  
  // Verifica título e URL
  const titleMatch = keywords.some(keyword => 
    title.includes(keyword) || url.includes(keyword)
  );
  
  if (titleMatch) return true;
  
  // Verifica conteúdo (precisa de pelo menos 2 palavras-chave)
  const contentMatches = keywords.filter(keyword => bodyText.includes(keyword));
  return contentMatches.length >= 2;
}

// Exporta para uso global (content scripts)
if (typeof window !== 'undefined') {
  window.extractTextFromHTML = extractTextFromHTML;
  window.extractTextFromElement = extractTextFromElement;
  window.isLikelyEdital = isLikelyEdital;
  window.REMOVE_SELECTORS = REMOVE_SELECTORS;
  window.CONTENT_SELECTORS = CONTENT_SELECTORS;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    extractTextFromHTML,
    extractTextFromElement,
    isLikelyEdital,
    REMOVE_SELECTORS,
    CONTENT_SELECTORS
  };
}

