/**
 * Extração de texto de PDFs usando PDF.js
 * Otimizado para PDFs grandes com chunking e limites
 */

// Configurações
const PDF_CONFIG = {
  MAX_PAGES: 100,              // Máximo de páginas a processar
  MAX_CHARACTERS: 200000,      // Máximo de caracteres (200k)
  CHUNK_SIZE: 10,              // Processa 10 páginas por vez
  CDN_VERSION: '3.11.174',     // Versão do PDF.js
  TIMEOUT: 30000               // Timeout de 30 segundos
};

/**
 * Carrega PDF.js (já deve estar carregado via script tag no HTML)
 * @returns {Promise<Object>} Biblioteca PDF.js
 */
async function loadPDFJS() {
  // #region agent log
  fetch('http://127.0.0.1:7242/ingest/c6b60708-9354-425f-9087-b5b933d55eed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'pdf-extractor.js:19',message:'loadPDFJS: verificando',data:{hasPdfjsLib:typeof pdfjsLib !== 'undefined'},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
  // #endregion
  
  if (typeof pdfjsLib !== 'undefined') {
    // Configura worker para usar arquivo local
    if (!pdfjsLib.GlobalWorkerOptions.workerSrc || pdfjsLib.GlobalWorkerOptions.workerSrc.includes('cdnjs')) {
      // Tenta usar worker local, fallback para CDN se não disponível
      try {
        pdfjsLib.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL('libs/pdf.worker.min.js');
      } catch (e) {
        // Se chrome.runtime não disponível (contexto de página web), usa CDN
        pdfjsLib.GlobalWorkerOptions.workerSrc = 
          `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDF_CONFIG.CDN_VERSION}/pdf.worker.min.js`;
      }
    }
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/c6b60708-9354-425f-9087-b5b933d55eed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'pdf-extractor.js:32',message:'loadPDFJS: sucesso - já carregado',data:{},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
    // #endregion
    return pdfjsLib;
  }
  
  // Aguarda até 10 segundos para PDF.js carregar
  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    const maxWait = 10000;
    
    const checkInterval = setInterval(() => {
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/c6b60708-9354-425f-9087-b5b933d55eed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'pdf-extractor.js:44',message:'loadPDFJS: aguardando',data:{hasPdfjsLib:typeof pdfjsLib !== 'undefined',elapsed:Date.now()-startTime},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
      // #endregion
      
      if (typeof pdfjsLib !== 'undefined') {
        clearInterval(checkInterval);
        // Configura worker
        try {
          pdfjsLib.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL('libs/pdf.worker.min.js');
        } catch (e) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = 
            `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDF_CONFIG.CDN_VERSION}/pdf.worker.min.js`;
        }
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/c6b60708-9354-425f-9087-b5b933d55eed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'pdf-extractor.js:55',message:'loadPDFJS: sucesso',data:{},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
        // #endregion
        resolve(pdfjsLib);
      } else if (Date.now() - startTime > maxWait) {
        clearInterval(checkInterval);
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/c6b60708-9354-425f-9087-b5b933d55eed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'pdf-extractor.js:62',message:'loadPDFJS: timeout',data:{},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
        // #endregion
        reject(new Error('Timeout: PDF.js não carregou. Verifique se o arquivo libs/pdf.min.js existe.'));
      }
    }, 100);
  });
}

/**
 * Extrai texto de uma página do PDF
 * @param {Object} page - Objeto de página do PDF.js
 * @returns {Promise<string>} Texto da página
 */
async function extractPageText(page) {
  try {
    const textContent = await page.getTextContent();
    
    // Processa itens de texto mantendo estrutura
    const textItems = textContent.items
      .filter(item => item.str && item.str.trim().length > 0)
      .map(item => item.str.trim());
    
    // Agrupa por linhas baseado em posição Y (aproximado)
    const lines = [];
    let currentLine = [];
    let lastY = null;
    
    for (const item of textContent.items) {
      if (!item.str || !item.str.trim()) continue;
      
      const y = Math.round(item.transform[5]); // Posição Y
      
      if (lastY === null || Math.abs(y - lastY) < 5) {
        // Mesma linha (tolerância de 5px)
        currentLine.push(item.str.trim());
      } else {
        // Nova linha
        if (currentLine.length > 0) {
          lines.push(currentLine.join(' '));
        }
        currentLine = [item.str.trim()];
      }
      lastY = y;
    }
    
    if (currentLine.length > 0) {
      lines.push(currentLine.join(' '));
    }
    
    return lines.join('\n');
  } catch (error) {
    console.error('Erro ao extrair texto da página:', error);
    return '';
  }
}

/**
 * Processa PDF em chunks para melhor performance
 * @param {Object} pdf - Objeto PDF do PDF.js
 * @param {Function} onProgress - Callback de progresso (opcional)
 * @returns {Promise<Object>} { text, pagesProcessed, totalPages, truncated }
 */
async function processPDFInChunks(pdf, onProgress = null) {
  const totalPages = pdf.numPages;
  const pagesToProcess = Math.min(totalPages, PDF_CONFIG.MAX_PAGES);
  let fullText = '';
  let pagesProcessed = 0;
  let characterCount = 0;
  
  // Processa em chunks
  for (let startPage = 1; startPage <= pagesToProcess; startPage += PDF_CONFIG.CHUNK_SIZE) {
    const endPage = Math.min(startPage + PDF_CONFIG.CHUNK_SIZE - 1, pagesToProcess);
    
    // Processa chunk de páginas
    const pagePromises = [];
    for (let i = startPage; i <= endPage; i++) {
      pagePromises.push(
        pdf.getPage(i).then(page => extractPageText(page))
      );
    }
    
    const pageTexts = await Promise.all(pagePromises);
    
    // Adiciona textos ao resultado
    for (const pageText of pageTexts) {
      if (characterCount + pageText.length > PDF_CONFIG.MAX_CHARACTERS) {
        // Limita tamanho
        const remainingChars = PDF_CONFIG.MAX_CHARACTERS - characterCount;
        fullText += pageText.substring(0, remainingChars);
        fullText += '\n\n[Documento truncado por limite de caracteres]';
        
        if (onProgress) {
          onProgress({
            pagesProcessed: pagesProcessed + 1,
            totalPages,
            percentage: Math.round((pagesProcessed + 1) / totalPages * 100),
            truncated: true
          });
        }
        
        return {
          text: fullText.trim(),
          pagesProcessed: pagesProcessed + 1,
          totalPages,
          truncated: true
        };
      }
      
      fullText += pageText + '\n\n';
      characterCount += pageText.length;
      pagesProcessed++;
    }
    
    // Callback de progresso
    if (onProgress) {
      onProgress({
        pagesProcessed,
        totalPages,
        percentage: Math.round(pagesProcessed / totalPages * 100),
        truncated: false
      });
    }
    
    // Pequeno delay para não bloquear UI
    if (startPage + PDF_CONFIG.CHUNK_SIZE <= pagesToProcess) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }
  }
  
  const truncated = pagesProcessed < totalPages;
  if (truncated) {
    fullText += `\n\n[Documento truncado: ${pagesProcessed} de ${totalPages} páginas processadas]`;
  }
  
  return {
    text: fullText.trim(),
    pagesProcessed,
    totalPages,
    truncated
  };
}

/**
 * Extrai texto de um PDF a partir de uma URL
 * @param {string} pdfUrl - URL do PDF
 * @param {Object} options - Opções de extração
 * @param {number} options.maxPages - Máximo de páginas (padrão: 100)
 * @param {number} options.maxCharacters - Máximo de caracteres (padrão: 200000)
 * @param {Function} options.onProgress - Callback de progresso
 * @returns {Promise<string>} Texto extraído e normalizado
 */
async function extractTextFromPDF(pdfUrl, options = {}) {
  const startTime = Date.now();
  
  try {
    // Carrega PDF.js
    const pdfjsLib = await loadPDFJS();
    
    // Configura timeout
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Timeout na extração do PDF')), PDF_CONFIG.TIMEOUT);
    });
    
    // Carrega PDF
    const loadPromise = pdfjsLib.getDocument({
      url: pdfUrl,
      verbosity: 0 // Reduz logs
    }).promise;
    
    const pdf = await Promise.race([loadPromise, timeoutPromise]);
    
    // Processa PDF
    const result = await processPDFInChunks(pdf, options.onProgress);
    
    const processingTime = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`PDF extraído: ${result.pagesProcessed} páginas em ${processingTime}s`);
    
    if (result.truncated) {
      console.warn(`PDF truncado: ${result.pagesProcessed}/${result.totalPages} páginas`);
    }
    
    return result.text;
  } catch (error) {
    console.error('Erro ao extrair texto do PDF:', error);
    throw new Error(`Falha na extração do PDF: ${error.message}`);
  }
}

/**
 * Extrai texto de um PDF a partir de um ArrayBuffer
 * @param {ArrayBuffer} pdfData - Dados do PDF
 * @param {Object} options - Opções de extração
 * @returns {Promise<string>} Texto extraído
 */
async function extractTextFromPDFBuffer(pdfData, options = {}) {
  const startTime = Date.now();
  
  try {
    const pdfjsLib = await loadPDFJS();
    
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Timeout na extração do PDF')), PDF_CONFIG.TIMEOUT);
    });
    
    const loadPromise = pdfjsLib.getDocument({
      data: pdfData,
      verbosity: 0
    }).promise;
    
    const pdf = await Promise.race([loadPromise, timeoutPromise]);
    const result = await processPDFInChunks(pdf, options.onProgress);
    
    const processingTime = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`PDF extraído: ${result.pagesProcessed} páginas em ${processingTime}s`);
    
    return result.text;
  } catch (error) {
    console.error('Erro ao extrair texto do PDF:', error);
    throw new Error(`Falha na extração do PDF: ${error.message}`);
  }
}

/**
 * Verifica se uma URL é um PDF
 * @param {string} url - URL a ser verificada
 * @returns {boolean}
 */
function isPDFUrl(url) {
  if (!url) return false;
  const lowerUrl = url.toLowerCase();
  return lowerUrl.endsWith('.pdf') || 
         lowerUrl.includes('.pdf?') ||
         lowerUrl.includes('.pdf#') ||
         lowerUrl.includes('application/pdf');
}

/**
 * Obtém informações básicas do PDF sem extrair todo o texto
 * @param {string} pdfUrl - URL do PDF
 * @returns {Promise<Object>} { numPages, title, metadata }
 */
async function getPDFInfo(pdfUrl) {
  try {
    const pdfjsLib = await loadPDFJS();
    const pdf = await pdfjsLib.getDocument(pdfUrl).promise;
    
    const metadata = await pdf.getMetadata().catch(() => ({}));
    
    return {
      numPages: pdf.numPages,
      title: metadata.info?.Title || null,
      metadata: metadata.info || {}
    };
  } catch (error) {
    console.error('Erro ao obter informações do PDF:', error);
    return { numPages: 0, title: null, metadata: {} };
  }
}

// Exporta para uso global (content scripts)
if (typeof window !== 'undefined') {
  window.extractTextFromPDF = extractTextFromPDF;
  window.extractTextFromPDFBuffer = extractTextFromPDFBuffer;
  window.isPDFUrl = isPDFUrl;
  window.loadPDFJS = loadPDFJS;
  window.getPDFInfo = getPDFInfo;
  window.PDF_CONFIG = PDF_CONFIG;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { 
    extractTextFromPDF, 
    extractTextFromPDFBuffer, 
    isPDFUrl,
    loadPDFJS,
    getPDFInfo,
    PDF_CONFIG
  };
}
