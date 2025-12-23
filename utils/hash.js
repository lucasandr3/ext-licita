/**
 * Geração de hash SHA256
 */

/**
 * Gera hash SHA256 de uma string
 * @param {string} content - Conteúdo a ser hasheado
 * @returns {Promise<string>} Hash hexadecimal
 */
async function generateHash(content) {
  const encoder = new TextEncoder();
  const data = encoder.encode(content);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Normaliza texto removendo espaços extras e formatação
 * @param {string} text - Texto a ser normalizado
 * @returns {string} Texto normalizado
 */
function normalizeText(text) {
  return text
    .replace(/\s+/g, ' ') // Remove espaços múltiplos
    .replace(/\n+/g, '\n') // Remove quebras de linha múltiplas
    .trim();
}

/**
 * Gera hash de conteúdo normalizado
 * @param {string} content - Conteúdo a ser hasheado
 * @returns {Promise<string>} Hash hexadecimal
 */
async function generateHashFromContent(content) {
  const normalized = normalizeText(content);
  return generateHash(normalized);
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { generateHash, normalizeText, generateHashFromContent };
}

