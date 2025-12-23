/**
 * Field Matcher - Algoritmo de Matching Inteligente
 * Identifica campos de formulário usando múltiplos atributos e calcula score de confiança
 */

class FieldMatcher {
  constructor() {
    // Padrões de matching para cada tipo de campo
    this.fieldPatterns = {
      cnpj: {
        keywords: ['cnpj', 'cnpj_empresa', 'empresa_cnpj', 'cnpj_emp', 'cnpjempresa', 'documento_cnpj'],
        score: {
          exact: 100,
          partial: 80,
          keyword: 60,
          generic: 30
        }
      },
      razaoSocial: {
        keywords: ['razao_social', 'razaosocial', 'razao', 'razao social', 'nome_empresa', 'nomeempresa', 'empresa_nome', 'denominacao'],
        score: {
          exact: 100,
          partial: 80,
          keyword: 60,
          generic: 30
        }
      },
      nomeFantasia: {
        keywords: ['nome_fantasia', 'nomefantasia', 'fantasia', 'nome fantasia', 'trade_name', 'tradename'],
        score: {
          exact: 100,
          partial: 80,
          keyword: 60,
          generic: 30
        }
      },
      logradouro: {
        keywords: ['logradouro', 'endereco', 'endereço', 'rua', 'rua_avenida', 'ruaavenida', 'street', 'address'],
        score: {
          exact: 100,
          partial: 80,
          keyword: 60,
          generic: 30
        }
      },
      numero: {
        keywords: ['numero', 'número', 'num', 'numero_endereco', 'numeroendereco', 'number', 'address_number'],
        score: {
          exact: 100,
          partial: 80,
          keyword: 60,
          generic: 30
        }
      },
      complemento: {
        keywords: ['complemento', 'complemento_endereco', 'complementoendereco', 'complement', 'additional'],
        score: {
          exact: 100,
          partial: 80,
          keyword: 60,
          generic: 20
        }
      },
      bairro: {
        keywords: ['bairro', 'neighborhood', 'distrito', 'district'],
        score: {
          exact: 100,
          partial: 80,
          keyword: 60,
          generic: 30
        }
      },
      cidade: {
        keywords: ['cidade', 'city', 'municipio', 'município', 'municipality'],
        score: {
          exact: 100,
          partial: 80,
          keyword: 60,
          generic: 30
        }
      },
      uf: {
        keywords: ['uf', 'estado', 'state', 'uf_estado', 'ufestado'],
        score: {
          exact: 100,
          partial: 80,
          keyword: 60,
          generic: 30
        }
      },
      cep: {
        keywords: ['cep', 'postal_code', 'postalcode', 'zip', 'zipcode'],
        score: {
          exact: 100,
          partial: 80,
          keyword: 60,
          generic: 30
        }
      },
      responsavelNome: {
        keywords: ['responsavel', 'responsável', 'representante', 'representante_legal', 'representantelegal', 'nome_responsavel', 'nomeresponsavel', 'diretor', 'gerente'],
        score: {
          exact: 100,
          partial: 80,
          keyword: 60,
          generic: 30
        }
      },
      responsavelCpf: {
        keywords: ['cpf', 'cpf_responsavel', 'cpfresponsavel', 'cpf_representante', 'cpfrepresentante', 'documento_cpf'],
        score: {
          exact: 100,
          partial: 80,
          keyword: 60,
          generic: 30
        }
      },
      responsavelCargo: {
        keywords: ['cargo', 'cargo_responsavel', 'cargoresponsavel', 'funcao', 'função', 'position', 'role'],
        score: {
          exact: 100,
          partial: 80,
          keyword: 60,
          generic: 20
        }
      },
      email: {
        keywords: ['email', 'e-mail', 'email_contato', 'emailcontato', 'correio', 'mail'],
        score: {
          exact: 100,
          partial: 80,
          keyword: 60,
          generic: 40
        }
      },
      telefone: {
        keywords: ['telefone', 'phone', 'tel', 'telefone_contato', 'telefonecontato', 'fone', 'celular', 'mobile'],
        score: {
          exact: 100,
          partial: 80,
          keyword: 60,
          generic: 30
        }
      }
    };
  }
  
  /**
   * Normaliza texto para matching (remove acentos, lowercase, etc.)
   * @param {string} text - Texto a normalizar
   * @returns {string} Texto normalizado
   */
  normalizeText(text) {
    if (!text) return '';
    
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // Remove acentos
      .replace(/[^a-z0-9]/g, '_') // Substitui caracteres especiais por underscore
      .replace(/_+/g, '_') // Remove underscores duplicados
      .replace(/^_|_$/g, ''); // Remove underscores no início/fim
  }
  
  /**
   * Obtém todos os atributos relevantes de um elemento
   * @param {HTMLElement} element - Elemento do formulário
   * @returns {Object} Objeto com atributos normalizados
   */
  getElementAttributes(element) {
    const attrs = {
      id: element.id || '',
      name: element.name || '',
      placeholder: element.placeholder || '',
      type: element.type || 'text',
      className: element.className || ''
    };
    
    // Busca label associado
    let label = '';
    if (element.id) {
      const labelElement = document.querySelector(`label[for="${element.id}"]`);
      if (labelElement) {
        label = labelElement.textContent || '';
      }
    }
    
    // Busca label pai
    if (!label && element.parentElement) {
      const parentLabel = element.parentElement.closest('label');
      if (parentLabel) {
        label = parentLabel.textContent || '';
      }
    }
    
    // Busca aria-label
    const ariaLabel = element.getAttribute('aria-label') || '';
    
    // Busca data-* attributes
    const dataAttrs = {};
    Array.from(element.attributes).forEach(attr => {
      if (attr.name.startsWith('data-')) {
        dataAttrs[attr.name] = attr.value;
      }
    });
    
    return {
      ...attrs,
      label: label.trim(),
      ariaLabel: ariaLabel.trim(),
      dataAttrs
    };
  }
  
  /**
   * Calcula score de matching para um campo
   * @param {HTMLElement} element - Elemento do formulário
   * @param {string} fieldType - Tipo de campo (cnpj, razaoSocial, etc.)
   * @returns {number} Score de 0 a 100
   */
  calculateScore(element, fieldType) {
    const pattern = this.fieldPatterns[fieldType];
    if (!pattern) return 0;
    
    const attrs = this.getElementAttributes(element);
    const normalizedAttrs = {
      id: this.normalizeText(attrs.id),
      name: this.normalizeText(attrs.name),
      placeholder: this.normalizeText(attrs.placeholder),
      label: this.normalizeText(attrs.label),
      ariaLabel: this.normalizeText(attrs.ariaLabel)
    };
    
    let maxScore = 0;
    
    // Verifica cada keyword
    for (const keyword of pattern.keywords) {
      const normalizedKeyword = this.normalizeText(keyword);
      
      // Verifica match exato
      if (normalizedAttrs.id === normalizedKeyword || 
          normalizedAttrs.name === normalizedKeyword) {
        maxScore = Math.max(maxScore, pattern.score.exact);
      }
      
      // Verifica match parcial (contém)
      const partialMatches = [
        normalizedAttrs.id.includes(normalizedKeyword),
        normalizedAttrs.name.includes(normalizedKeyword),
        normalizedAttrs.placeholder.includes(normalizedKeyword),
        normalizedAttrs.label.includes(normalizedKeyword),
        normalizedAttrs.ariaLabel.includes(normalizedKeyword)
      ];
      
      if (partialMatches.some(m => m)) {
        maxScore = Math.max(maxScore, pattern.score.partial);
      }
      
      // Verifica se keyword está presente em qualquer atributo
      const keywordMatches = [
        normalizedAttrs.id.includes(normalizedKeyword),
        normalizedAttrs.name.includes(normalizedKeyword),
        normalizedAttrs.placeholder.includes(normalizedKeyword),
        normalizedAttrs.label.includes(normalizedKeyword),
        normalizedAttrs.ariaLabel.includes(normalizedKeyword)
      ];
      
      if (keywordMatches.some(m => m)) {
        maxScore = Math.max(maxScore, pattern.score.keyword);
      }
    }
    
    // Bonus por tipo de campo específico
    if (fieldType === 'email' && attrs.type === 'email') {
      maxScore = Math.max(maxScore, 50);
    }
    
    if (fieldType === 'telefone' && (attrs.type === 'tel' || attrs.type === 'phone')) {
      maxScore = Math.max(maxScore, 50);
    }
    
    // Penalidade se campo for do tipo errado
    if (fieldType === 'email' && attrs.type !== 'email' && attrs.type !== 'text') {
      maxScore = Math.max(0, maxScore - 20);
    }
    
    return maxScore;
  }
  
  /**
   * Faz match de um campo com todos os tipos possíveis
   * @param {HTMLElement} element - Elemento do formulário
   * @returns {Object|null} Objeto com fieldType e score, ou null se não houver match
   */
  matchField(element) {
    // Ignora campos de senha, hidden, submit, etc.
    const type = element.type || 'text';
    if (['password', 'hidden', 'submit', 'button', 'reset'].includes(type)) {
      return null;
    }
    
    // Ignora campos desabilitados ou readonly (mas pode ser útil para alguns casos)
    // if (element.disabled || element.readOnly) {
    //   return null;
    // }
    
    let bestMatch = null;
    let bestScore = 0;
    const threshold = 30; // Score mínimo para considerar match
    
    // Testa cada tipo de campo
    for (const fieldType of Object.keys(this.fieldPatterns)) {
      const score = this.calculateScore(element, fieldType);
      
      if (score > bestScore && score >= threshold) {
        bestScore = score;
        bestMatch = {
          fieldType,
          score,
          element,
          attributes: this.getElementAttributes(element)
        };
      }
    }
    
    return bestMatch;
  }
  
  /**
   * Faz match de múltiplos campos
   * @param {HTMLElement[]} elements - Array de elementos
   * @returns {Array} Array de matches ordenados por score
   */
  matchFields(elements) {
    const matches = [];
    
    for (const element of elements) {
      const match = this.matchField(element);
      if (match) {
        matches.push(match);
      }
    }
    
    // Ordena por score (maior primeiro)
    matches.sort((a, b) => b.score - a.score);
    
    // Remove duplicatas (mesmo elemento com diferentes tipos)
    const seen = new Set();
    return matches.filter(match => {
      const key = `${match.element.tagName}-${match.element.id || match.element.name || match.element.className}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }
}

// Exporta instância singleton
if (typeof window !== 'undefined') {
  window.FieldMatcher = FieldMatcher;
}

// Exporta para módulos
if (typeof module !== 'undefined' && module.exports) {
  module.exports = FieldMatcher;
}
