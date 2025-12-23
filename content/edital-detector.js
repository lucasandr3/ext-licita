/**
 * Content Script - Detector de Editais
 * Detecta e extrai conteúdo de editais (PDF e HTML)
 * Usa utilitários otimizados para extração e normalização
 */

/**
 * Palavras-chave para detectar editais em HTML
 */
const EDITAL_KEYWORDS = [
  'edital',
  'licitação',
  'pregão',
  'tomada de preços',
  'concorrência',
  'dispensa',
  'inexigibilidade',
  'modalidade',
  'objeto',
  'edital de licitação',
  'processo licitatório'
];

/**
 * Classe principal para detecção de editais
 */
class EditalDetector {
  constructor() {
    this.detectedEdital = null;
    this.isProcessing = false;
    this.utilsLoaded = {
      pdf: false,
      html: false,
      normalizer: false
    };
    this.init();
  }
  
  /**
   * Inicializa o detector
   */
  init() {
    // Aguarda carregamento completo da página
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.detect());
    } else {
      this.detect();
    }
    
    // Monitora mudanças no DOM (SPAs)
    const observer = new MutationObserver(() => {
      if (!this.detectedEdital && !this.isProcessing) {
        this.detect();
      }
    });
    
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }
  
  /**
   * Detecta edital na página
   */
  async detect() {
    if (this.isProcessing) return;
    this.isProcessing = true;
    
    try {
      // Verifica se é PDF direto
      if (this.isPDFPage()) {
        const pdfContent = await this.extractPDFContent();
        if (pdfContent) {
          await this.processEdital(pdfContent, 'pdf');
          return;
        }
      }
      
      // Verifica se há link de PDF para baixar (mesmo que não seja página PDF)
      const pdfUrl = this.getPDFUrl();
      if (pdfUrl) {
        console.log('PDF detectado em link de download:', pdfUrl);
        const pdfContent = await this.extractPDFContent();
        if (pdfContent) {
          await this.processEdital(pdfContent, 'pdf');
          return;
        }
      }
      
      // Verifica se é HTML com palavras-chave
      if (this.isEditalHTML()) {
        const htmlContent = await this.extractHTMLContent();
        if (htmlContent) {
          await this.processEdital(htmlContent, 'html');
        }
      }
    } catch (error) {
      console.error('Erro ao detectar edital:', error);
    } finally {
      this.isProcessing = false;
    }
  }
  
  /**
   * Verifica se a página é um PDF
   */
  isPDFPage() {
    const url = window.location.href.toLowerCase();
    
    // Verifica URL
    if (url.endsWith('.pdf') || url.includes('.pdf?') || url.includes('.pdf#')) {
      return true;
    }
    
    // Verifica elementos embed/iframe
    const pdfElements = document.querySelectorAll('embed[type="application/pdf"], iframe[src*=".pdf"]');
    return pdfElements.length > 0;
  }
  
  /**
   * Verifica se HTML contém palavras-chave de edital
   */
  isEditalHTML() {
    const bodyText = document.body.innerText.toLowerCase();
    const titleText = document.title.toLowerCase();
    const url = window.location.href.toLowerCase();
    
    // Verifica título e URL
    const titleMatch = EDITAL_KEYWORDS.some(keyword => 
      titleText.includes(keyword) || url.includes(keyword)
    );
    
    if (titleMatch) return true;
    
    // Verifica conteúdo do corpo
    const contentMatch = EDITAL_KEYWORDS.some(keyword => 
      bodyText.includes(keyword)
    );
    
    // Verifica se há ocorrências suficientes (pelo menos 2 palavras-chave)
    if (contentMatch) {
      const matches = EDITAL_KEYWORDS.filter(keyword => bodyText.includes(keyword));
      return matches.length >= 2;
    }
    
    return false;
  }
  
  /**
   * Extrai conteúdo de PDF usando utilitário otimizado
   */
  async extractPDFContent() {
    try {
      const pdfUrl = this.getPDFUrl();
      if (!pdfUrl) return null;
      
      console.log('Tentando extrair PDF da URL:', pdfUrl);
      
      // Tenta extrair diretamente da URL
      let rawText = null;
      const extractor = await this.loadPDFExtractor();
      
      try {
        rawText = await extractor.extractTextFromPDF(pdfUrl, {
          maxPages: 100,
          maxCharacters: 200000,
          onProgress: (progress) => {
            if (progress.percentage % 25 === 0) {
              console.log(`Extraindo PDF: ${progress.percentage}%`);
            }
          }
        });
      } catch (urlError) {
        // Se falhar com URL direta, tenta baixar o arquivo primeiro
        console.warn('Falha ao extrair diretamente da URL, tentando download:', urlError);
        
        try {
          const response = await fetch(pdfUrl, {
            method: 'GET',
            headers: {
              'Accept': 'application/pdf'
            }
          });
          
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
          }
          
          const arrayBuffer = await response.arrayBuffer();
          rawText = await extractor.extractTextFromPDFBuffer(arrayBuffer, {
            maxPages: 100,
            maxCharacters: 200000,
            onProgress: (progress) => {
              if (progress.percentage % 25 === 0) {
                console.log(`Extraindo PDF baixado: ${progress.percentage}%`);
              }
            }
          });
        } catch (downloadError) {
          console.error('Erro ao baixar e extrair PDF:', downloadError);
          throw new Error(`Não foi possível extrair o PDF: ${downloadError.message}`);
        }
      }
      
      if (!rawText || rawText.trim().length < 100) {
        throw new Error('PDF extraído está vazio ou muito curto');
      }
      
      // Normaliza texto
      const normalizer = await this.loadTextNormalizer();
      const normalizedText = normalizer.normalizeText(rawText, {
        removeUrls: true,
        removeDuplicates: true,
        normalizeNumbers: true,
        maxEmptyLines: 2
      });
      
      return normalizedText;
    } catch (error) {
      console.error('Erro ao extrair PDF:', error);
      return null;
    }
  }
  
  /**
   * Obtém URL do PDF
   */
  getPDFUrl() {
    const url = window.location.href;
    
    // 1. Verifica se a própria URL é um PDF
    if (url.toLowerCase().endsWith('.pdf') || url.includes('.pdf')) {
      return url;
    }
    
    // 2. Verifica embed/iframe
    const embed = document.querySelector('embed[type="application/pdf"]');
    if (embed && embed.src) return embed.src;
    
    const iframe = document.querySelector('iframe[src*=".pdf"]');
    if (iframe && iframe.src) return iframe.src;
    
    // 3. Verifica links com .pdf na URL
    const pdfLinks = document.querySelectorAll('a[href*=".pdf"], a[href*=".PDF"]');
    for (const link of pdfLinks) {
      const href = link.getAttribute('href');
      if (href) {
        try {
          const absoluteUrl = new URL(href, window.location.origin).href;
          if (absoluteUrl.toLowerCase().includes('.pdf')) {
            return absoluteUrl;
          }
        } catch (e) {
          if (href.toLowerCase().includes('.pdf')) {
            return href.startsWith('http') ? href : new URL(href, window.location.origin).href;
          }
        }
      }
    }
    
    // 4. Verifica botões/elementos com atributo download
    const downloadElements = document.querySelectorAll('[download*=".pdf"], [download*=".PDF"]');
    for (const elem of downloadElements) {
      const downloadUrl = elem.getAttribute('href') || elem.getAttribute('data-url') || elem.getAttribute('data-href');
      if (downloadUrl && downloadUrl.toLowerCase().includes('.pdf')) {
        try {
          return downloadUrl.startsWith('http') ? downloadUrl : new URL(downloadUrl, window.location.origin).href;
        } catch (e) {
          continue;
        }
      }
    }
    
    // 5. Verifica links de download por texto (PNCP, ComprasNet, etc)
    const downloadTexts = ['baixar', 'download', 'visualizar', 'edital', 'pdf', 'documento'];
    const allLinks = document.querySelectorAll('a[href], button[onclick], [role="button"][href]');
    
    for (const elem of allLinks) {
      const text = (elem.textContent || elem.innerText || '').toLowerCase().trim();
      const href = elem.getAttribute('href') || elem.getAttribute('data-url') || elem.getAttribute('data-href');
      
      // Verifica se o texto sugere download de PDF
      const isDownloadLink = downloadTexts.some(keyword => text.includes(keyword));
      
      if (isDownloadLink && href) {
        // Tenta resolver a URL
        try {
          const absoluteUrl = href.startsWith('http') ? href : new URL(href, window.location.origin).href;
          
          // Verifica se a URL pode ser um PDF (mesmo sem extensão)
          // Alguns portais retornam PDF sem extensão na URL
          if (absoluteUrl.toLowerCase().includes('.pdf') || 
              absoluteUrl.includes('download') || 
              absoluteUrl.includes('visualizar') ||
              absoluteUrl.includes('documento') ||
              this.isLikelyPDFUrl(absoluteUrl)) {
            console.log('Link de download detectado:', absoluteUrl, 'Texto:', text);
            return absoluteUrl;
          }
        } catch (e) {
          continue;
        }
      }
    }
    
    // 6. Verifica elementos com onclick que podem fazer download
    const onclickElements = document.querySelectorAll('[onclick*="download"], [onclick*="Download"], [onclick*="pdf"], [onclick*="PDF"]');
    for (const elem of onclickElements) {
      const onclick = elem.getAttribute('onclick') || '';
      // Tenta extrair URL do onclick
      const urlMatch = onclick.match(/(?:['"])(https?:\/\/[^'"]+\.pdf[^'"]*)(?:['"])/i);
      if (urlMatch && urlMatch[1]) {
        return urlMatch[1];
      }
    }
    
    return null;
  }
  
  /**
   * Verifica se uma URL provavelmente retorna PDF (mesmo sem extensão)
   */
  isLikelyPDFUrl(url) {
    const lowerUrl = url.toLowerCase();
    
    // Padrões comuns de URLs que retornam PDF
    const pdfPatterns = [
      '/download',
      '/visualizar',
      '/documento',
      '/edital',
      '/pdf',
      'content-type=application/pdf',
      'tipo=pdf',
      'formato=pdf'
    ];
    
    return pdfPatterns.some(pattern => lowerUrl.includes(pattern));
  }
  
  /**
   * Carrega utilitário de extração de PDF
   */
  async loadPDFExtractor() {
    if (this.utilsLoaded.pdf && window.PDFExtractor) {
      return window.PDFExtractor;
    }
    
    return new Promise((resolve, reject) => {
      // Carrega script do utils via fetch e executa
      fetch(chrome.runtime.getURL('utils/pdf-extractor.js'))
        .then(response => response.text())
        .then(code => {
          // Executa código em contexto isolado
          const script = document.createElement('script');
          script.textContent = code;
          document.head.appendChild(script);
          
          // Aguarda um pouco para garantir que carregou
          setTimeout(() => {
            if (window.extractTextFromPDF) {
              window.PDFExtractor = {
                extractTextFromPDF: window.extractTextFromPDF,
                extractTextFromPDFBuffer: window.extractTextFromPDFBuffer,
                isPDFUrl: window.isPDFUrl
              };
              this.utilsLoaded.pdf = true;
              resolve(window.PDFExtractor);
            } else {
              reject(new Error('PDF extractor não carregou'));
            }
          }, 100);
        })
        .catch(reject);
    });
  }
  
  /**
   * Extrai conteúdo de HTML usando utilitário otimizado
   */
  async extractHTMLContent() {
    try {
      // Carrega funções de extração e normalização
      const htmlExtractor = await this.loadHTMLExtractor();
      const normalizer = await this.loadTextNormalizer();
      
      // Extrai texto HTML limpo
      const rawText = htmlExtractor.extractTextFromHTML({
        maxLength: 200000,
        removeHeaders: true,
        removeFooters: true,
        removeMenus: true
      });
      
      // Normaliza texto
      const normalizedText = normalizer.normalizeText(rawText, {
        removeUrls: true,
        removeDuplicates: true,
        normalizeNumbers: true,
        maxEmptyLines: 2
      });
      
      // Valida texto para IA
      const validation = normalizer.validateTextForAI(normalizedText);
      if (!validation.valid) {
        console.warn('Texto extraído pode não ser adequado:', validation.reason);
      }
      
      return normalizedText;
    } catch (error) {
      console.error('Erro ao extrair HTML:', error);
      // Fallback: extração simples
      const bodyText = document.body.innerText || document.body.textContent || '';
      return bodyText.substring(0, 200000).trim();
    }
  }
  
  /**
   * Carrega utilitário de extração de HTML
   */
  async loadHTMLExtractor() {
    if (this.utilsLoaded.html && window.HTMLExtractor) {
      return window.HTMLExtractor;
    }
    
    return new Promise((resolve, reject) => {
      // Tenta carregar via chrome.runtime.getURL
      const scriptUrl = chrome.runtime.getURL('utils/html-extractor.js');
      
      fetch(scriptUrl)
        .then(response => {
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
          }
          return response.text();
        })
        .then(code => {
          // Cria script e executa
          const script = document.createElement('script');
          script.textContent = code;
          script.onerror = () => reject(new Error('Erro ao executar script HTML extractor'));
          document.head.appendChild(script);
          
          // Aguarda um pouco para garantir que executou
          setTimeout(() => {
            if (window.extractTextFromHTML) {
              window.HTMLExtractor = {
                extractTextFromHTML: window.extractTextFromHTML,
                extractTextFromElement: window.extractTextFromElement,
                isLikelyEdital: window.isLikelyEdital
              };
              this.utilsLoaded.html = true;
              resolve(window.HTMLExtractor);
            } else {
              // Fallback: usa função básica inline
              console.warn('HTML extractor não carregou, usando fallback');
              window.HTMLExtractor = {
                extractTextFromHTML: (options = {}) => {
                  // Extração básica inline
                  const clone = document.cloneNode(true);
                  clone.querySelectorAll('script, style, noscript, nav, header, footer').forEach(el => el.remove());
                  const text = clone.body.innerText || clone.body.textContent || '';
                  return text.replace(/\s+/g, ' ').trim().substring(0, options.maxLength || 200000);
                }
              };
              this.utilsLoaded.html = true;
              resolve(window.HTMLExtractor);
            }
          }, 200);
        })
        .catch(error => {
          console.error('Erro ao carregar HTML extractor:', error);
          // Fallback em caso de erro
          window.HTMLExtractor = {
            extractTextFromHTML: (options = {}) => {
              const clone = document.cloneNode(true);
              clone.querySelectorAll('script, style, noscript, nav, header, footer').forEach(el => el.remove());
              const text = clone.body.innerText || clone.body.textContent || '';
              return text.replace(/\s+/g, ' ').trim().substring(0, options.maxLength || 200000);
            }
          };
          this.utilsLoaded.html = true;
          resolve(window.HTMLExtractor);
        });
    });
  }
  
  /**
   * Carrega utilitário de normalização de texto
   */
  async loadTextNormalizer() {
    if (this.utilsLoaded.normalizer && window.TextNormalizer) {
      return window.TextNormalizer;
    }
    
    return new Promise((resolve, reject) => {
      fetch(chrome.runtime.getURL('utils/text-normalizer.js'))
        .then(response => response.text())
        .then(code => {
          const script = document.createElement('script');
          script.textContent = code;
          document.head.appendChild(script);
          
          setTimeout(() => {
            if (window.normalizeText) {
              window.TextNormalizer = {
                normalizeText: window.normalizeText,
                validateTextForAI: window.validateTextForAI
              };
              this.utilsLoaded.normalizer = true;
              resolve(window.TextNormalizer);
            } else {
              reject(new Error('Text normalizer não carregou'));
            }
          }, 100);
        })
        .catch(reject);
    });
  }
  
  /**
   * Processa edital detectado
   */
  async processEdital(content, type) {
    if (!content || content.length < 100) {
      return; // Conteúdo muito curto, provavelmente não é edital
    }
    
    try {
      // Gera hash
      const hash = await this.generateHash(content);
      
      // Armazena informações
      this.detectedEdital = {
        content,
        hash,
        type,
        url: window.location.href,
        title: document.title,
        detectedAt: Date.now(),
        length: content.length
      };
      
      // Envia para service worker
      chrome.runtime.sendMessage({
        type: 'EDITAL_DETECTED',
        data: this.detectedEdital
      });
      
      // Adiciona indicador visual
      this.showIndicator();
    } catch (error) {
      console.error('Erro ao processar edital:', error);
    }
  }
  
  /**
   * Gera hash SHA256 do conteúdo
   */
  async generateHash(content) {
    const encoder = new TextEncoder();
    const data = encoder.encode(content);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }
  
  /**
   * Mostra indicador visual de edital detectado
   */
  showIndicator() {
    // Remove indicador anterior se existir
    const existing = document.getElementById('licitaia-indicator');
    if (existing) existing.remove();
    
    // Cria indicador
    const indicator = document.createElement('div');
    indicator.id = 'licitaia-indicator';
    indicator.innerHTML = '✓ Edital detectado pela LicitaIA';
    indicator.style.cssText = `
      position: fixed;
      top: 10px;
      right: 10px;
      background: #10B981;
      color: white;
      padding: 8px 16px;
      border-radius: 4px;
      font-size: 12px;
      z-index: 999999;
      box-shadow: 0 2px 8px rgba(0,0,0,0.2);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    `;
    
    document.body.appendChild(indicator);
    
    // Remove após 5 segundos
    setTimeout(() => {
      if (indicator.parentNode) {
        indicator.style.opacity = '0';
        indicator.style.transition = 'opacity 0.3s';
        setTimeout(() => indicator.remove(), 300);
      }
    }, 5000);
  }
  
  /**
   * Obtém informações do edital detectado
   */
  getEditalInfo() {
    return this.detectedEdital || { hasEdital: false };
  }
}

// Inicializa detector
const detector = new EditalDetector();

// Listener para mensagens do popup/service worker
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'GET_EDITAL_INFO') {
    const info = detector.getEditalInfo();
    sendResponse({ hasEdital: !!info.content, ...info });
  }
  return true;
});
