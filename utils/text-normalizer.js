/**
 * Normalização de texto
 * Remove espaços excessivos, quebras desnecessárias e caracteres inválidos
 * Prepara texto para processamento por IA
 */

// Caracteres inválidos ou problemáticos
const INVALID_CHARS = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;

// Caracteres de controle Unicode
const CONTROL_CHARS = /[\u200B-\u200D\uFEFF]/g;

// Espaços Unicode problemáticos
const UNICODE_SPACES = /[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g;

/**
 * Remove caracteres inválidos
 * @param {string} text - Texto a ser limpo
 * @returns {string} Texto sem caracteres inválidos
 */
function removeInvalidChars(text) {
  if (!text) return '';
  
  return text
    .replace(INVALID_CHARS, '')           // Remove caracteres de controle
    .replace(CONTROL_CHARS, '')          // Remove zero-width spaces
    .replace(UNICODE_SPACES, ' ');       // Normaliza espaços Unicode
}

/**
 * Normaliza espaços em branco
 * @param {string} text - Texto a ser normalizado
 * @returns {string} Texto com espaços normalizados
 */
function normalizeWhitespace(text) {
  if (!text) return '';
  
  return text
    .replace(/\t/g, ' ')                  // Tabs para espaços
    .replace(/[ \u00A0]+/g, ' ')         // Múltiplos espaços para um
    .replace(/^[ \t]+|[ \t]+$/gm, '');   // Remove espaços no início/fim de linhas
}

/**
 * Normaliza quebras de linha
 * @param {string} text - Texto a ser normalizado
 * @param {number} maxConsecutive - Máximo de quebras consecutivas (padrão: 2)
 * @returns {string} Texto com quebras normalizadas
 */
function normalizeLineBreaks(text, maxConsecutive = 2) {
  if (!text) return '';
  
  // Normaliza diferentes tipos de quebra de linha
  text = text.replace(/\r\n/g, '\n');    // Windows
  text = text.replace(/\r/g, '\n');      // Mac antigo
  
  // Remove múltiplas quebras consecutivas
  const breakPattern = new RegExp(`\\n{${maxConsecutive + 1},}`, 'g');
  const replacement = '\n'.repeat(maxConsecutive);
  text = text.replace(breakPattern, replacement);
  
  return text;
}

/**
 * Remove linhas vazias excessivas
 * @param {string} text - Texto a ser processado
 * @param {number} maxEmptyLines - Máximo de linhas vazias consecutivas (padrão: 2)
 * @returns {string} Texto com linhas vazias reduzidas
 */
function removeExcessiveEmptyLines(text, maxEmptyLines = 2) {
  if (!text) return '';
  
  const lines = text.split('\n');
  const result = [];
  let emptyCount = 0;
  
  for (const line of lines) {
    const trimmed = line.trim();
    
    if (trimmed.length === 0) {
      emptyCount++;
      if (emptyCount <= maxEmptyLines) {
        result.push('');
      }
      // Ignora linhas vazias além do máximo
    } else {
      emptyCount = 0;
      result.push(line);
    }
  }
  
  return result.join('\n');
}

/**
 * Remove caracteres especiais problemáticos
 * @param {string} text - Texto a ser limpo
 * @returns {string} Texto limpo
 */
function removeProblematicChars(text) {
  if (!text) return '';
  
  return text
    .replace(/[\u200B-\u200D\uFEFF]/g, '')  // Zero-width spaces
    .replace(/[\u2028\u2029]/g, '\n')      // Line/paragraph separators para \n
    .replace(/[\u00AD]/g, '')              // Soft hyphens
    .replace(/[\u200E\u200F]/g, '');       // Left-to-right/Right-to-left marks
}

/**
 * Normaliza pontuação e formatação
 * @param {string} text - Texto a ser normalizado
 * @returns {string} Texto normalizado
 */
function normalizePunctuation(text) {
  if (!text) return '';
  
  return text
    .replace(/\.{3,}/g, '...')            // Múltiplos pontos para ...
    .replace(/\s+([.,;:!?])/g, '$1')      // Remove espaço antes de pontuação
    .replace(/([.,;:!?])\s{2,}/g, '$1 ')   // Normaliza espaço após pontuação
    .replace(/\s+([\)\]\}])/g, '$1')      // Remove espaço antes de fechamento
    .replace(/([\(\[\{])\s+/g, '$1');     // Remove espaço após abertura
}

/**
 * Remove URLs longas que podem poluir o texto
 * @param {string} text - Texto a ser processado
 * @returns {string} Texto sem URLs longas
 */
function removeLongUrls(text) {
  if (!text) return '';
  
  // Remove URLs muito longas (> 100 caracteres)
  const urlPattern = /https?:\/\/[^\s]{100,}/g;
  return text.replace(urlPattern, '[URL removida]');
}

/**
 * Normaliza números e datas
 * @param {string} text - Texto a ser processado
 * @returns {string} Texto com números normalizados
 */
function normalizeNumbers(text) {
  if (!text) return '';
  
  // Normaliza espaços em números (ex: "1 000" -> "1000")
  text = text.replace(/(\d)\s+(\d)/g, '$1$2');
  
  // Normaliza formatação de datas brasileiras
  text = text.replace(/(\d{2})\s*\/\s*(\d{2})\s*\/\s*(\d{4})/g, '$1/$2/$3');
  
  return text;
}

/**
 * Remove texto duplicado (linhas repetidas)
 * @param {string} text - Texto a ser processado
 * @returns {string} Texto sem duplicatas
 */
function removeDuplicateLines(text) {
  if (!text) return '';
  
  const lines = text.split('\n');
  const seen = new Set();
  const result = [];
  
  for (const line of lines) {
    const normalized = line.trim().toLowerCase();
    
    // Ignora linhas muito curtas ou vazias
    if (normalized.length < 10) {
      result.push(line);
      continue;
    }
    
    // Verifica se já viu esta linha (com tolerância)
    let isDuplicate = false;
    for (const seenLine of seen) {
      // Considera duplicata se 90% similar
      const similarity = calculateSimilarity(normalized, seenLine);
      if (similarity > 0.9) {
        isDuplicate = true;
        break;
      }
    }
    
    if (!isDuplicate) {
      seen.add(normalized);
      result.push(line);
    }
  }
  
  return result.join('\n');
}

/**
 * Calcula similaridade entre duas strings (Jaccard simplificado)
 * @param {string} str1 - Primeira string
 * @param {string} str2 - Segunda string
 * @returns {number} Similaridade entre 0 e 1
 */
function calculateSimilarity(str1, str2) {
  if (str1 === str2) return 1;
  if (str1.length === 0 || str2.length === 0) return 0;
  
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;
  
  // Comparação simples por palavras
  const words1 = new Set(str1.split(/\s+/));
  const words2 = new Set(str2.split(/\s+/));
  
  const intersection = new Set([...words1].filter(x => words2.has(x)));
  const union = new Set([...words1, ...words2]);
  
  return intersection.size / union.size;
}

/**
 * Normaliza texto completo - função principal
 * @param {string} text - Texto a ser normalizado
 * @param {Object} options - Opções de normalização
 * @param {boolean} options.removeUrls - Remove URLs longas (padrão: true)
 * @param {boolean} options.removeDuplicates - Remove linhas duplicadas (padrão: true)
 * @param {boolean} options.normalizeNumbers - Normaliza números (padrão: true)
 * @param {number} options.maxEmptyLines - Máximo de linhas vazias (padrão: 2)
 * @returns {string} Texto normalizado e pronto para IA
 */
function normalizeText(text, options = {}) {
  if (!text || typeof text !== 'string') {
    return '';
  }
  
  const {
    removeUrls = true,
    removeDuplicates = true,
    normalizeNumbers: normalizeNums = true,
    maxEmptyLines = 2
  } = options;
  
  let normalized = text;
  
  // Passo 1: Remove caracteres inválidos
  normalized = removeInvalidChars(normalized);
  
  // Passo 2: Remove caracteres problemáticos
  normalized = removeProblematicChars(normalized);
  
  // Passo 3: Normaliza espaços
  normalized = normalizeWhitespace(normalized);
  
  // Passo 4: Normaliza quebras de linha
  normalized = normalizeLineBreaks(normalized);
  
  // Passo 5: Remove linhas vazias excessivas
  normalized = removeExcessiveEmptyLines(normalized, maxEmptyLines);
  
  // Passo 6: Normaliza pontuação
  normalized = normalizePunctuation(normalized);
  
  // Passo 7: Normaliza números (opcional)
  if (normalizeNums) {
    normalized = normalizeNumbers(normalized);
  }
  
  // Passo 8: Remove URLs longas (opcional)
  if (removeUrls) {
    normalized = removeLongUrls(normalized);
  }
  
  // Passo 9: Remove duplicatas (opcional)
  if (removeDuplicates) {
    normalized = removeDuplicateLines(normalized);
  }
  
  // Passo 10: Trim final
  normalized = normalized.trim();
  
  return normalized;
}

/**
 * Valida se o texto está adequado para processamento por IA
 * @param {string} text - Texto a ser validado
 * @returns {Object} { valid, reason, length }
 */
function validateTextForAI(text) {
  if (!text) {
    return { valid: false, reason: 'Texto vazio', length: 0 };
  }
  
  const length = text.length;
  
  if (length < 50) {
    return { valid: false, reason: 'Texto muito curto (< 50 caracteres)', length };
  }
  
  if (length > 500000) {
    return { valid: false, reason: 'Texto muito longo (> 500k caracteres)', length };
  }
  
  // Verifica se tem conteúdo real (não só espaços/pontuação)
  const contentChars = text.replace(/[\s\.,;:!?\-\(\)\[\]{}]/g, '').length;
  if (contentChars < 30) {
    return { valid: false, reason: 'Pouco conteúdo textual', length };
  }
  
  return { valid: true, reason: 'OK', length };
}

// Exporta para uso global (content scripts)
if (typeof window !== 'undefined') {
  window.normalizeText = normalizeText;
  window.validateTextForAI = validateTextForAI;
  window.removeInvalidChars = removeInvalidChars;
  window.normalizeWhitespace = normalizeWhitespace;
  window.normalizeLineBreaks = normalizeLineBreaks;
  window.removeExcessiveEmptyLines = removeExcessiveEmptyLines;
  window.removeProblematicChars = removeProblematicChars;
  window.normalizePunctuation = normalizePunctuation;
  window.removeLongUrls = removeLongUrls;
  window.normalizeNumbers = normalizeNumbers;
  window.removeDuplicateLines = removeDuplicateLines;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    normalizeText,
    validateTextForAI,
    removeInvalidChars,
    normalizeWhitespace,
    normalizeLineBreaks,
    removeExcessiveEmptyLines,
    removeProblematicChars,
    normalizePunctuation,
    removeLongUrls,
    normalizeNumbers,
    removeDuplicateLines
  };
}

