/**
 * Formatter - Formatação de Dados
 * Formata e normaliza dados brasileiros (CNPJ, CPF, CEP, telefone)
 */

class Formatter {
  /**
   * Formata CNPJ (00.000.000/0000-00)
   * @param {string} value - CNPJ sem formatação
   * @returns {string} CNPJ formatado
   */
  formatCNPJ(value) {
    if (!value) return '';
    
    const numbers = value.replace(/\D/g, '');
    
    if (numbers.length === 0) return '';
    if (numbers.length <= 2) return numbers;
    if (numbers.length <= 5) return numbers.replace(/(\d{2})(\d)/, '$1.$2');
    if (numbers.length <= 8) return numbers.replace(/(\d{2})(\d{3})(\d)/, '$1.$2.$3');
    if (numbers.length <= 12) return numbers.replace(/(\d{2})(\d{3})(\d{3})(\d)/, '$1.$2.$3/$4');
    
    return numbers.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d)/, '$1.$2.$3/$4-$5');
  }
  
  /**
   * Remove formatação do CNPJ
   * @param {string} value - CNPJ formatado
   * @returns {string} CNPJ apenas com números
   */
  normalizeCNPJ(value) {
    if (!value) return '';
    return value.replace(/\D/g, '');
  }
  
  /**
   * Valida CNPJ
   * @param {string} cnpj - CNPJ a validar
   * @returns {boolean} True se válido
   */
  validateCNPJ(cnpj) {
    const numbers = this.normalizeCNPJ(cnpj);
    
    if (numbers.length !== 14) return false;
    
    // Verifica se todos os dígitos são iguais
    if (/^(\d)\1+$/.test(numbers)) return false;
    
    // Validação dos dígitos verificadores
    let length = numbers.length - 2;
    let sequence = numbers.substring(0, length);
    let digits = numbers.substring(length);
    let sum = 0;
    let pos = length - 7;
    
    for (let i = length; i >= 1; i--) {
      sum += sequence.charAt(length - i) * pos--;
      if (pos < 2) pos = 9;
    }
    
    let result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
    if (result !== parseInt(digits.charAt(0))) return false;
    
    length = length + 1;
    sequence = numbers.substring(0, length);
    sum = 0;
    pos = length - 7;
    
    for (let i = length; i >= 1; i--) {
      sum += sequence.charAt(length - i) * pos--;
      if (pos < 2) pos = 9;
    }
    
    result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
    if (result !== parseInt(digits.charAt(1))) return false;
    
    return true;
  }
  
  /**
   * Formata CPF (000.000.000-00)
   * @param {string} value - CPF sem formatação
   * @returns {string} CPF formatado
   */
  formatCPF(value) {
    if (!value) return '';
    
    const numbers = value.replace(/\D/g, '');
    
    if (numbers.length === 0) return '';
    if (numbers.length <= 3) return numbers;
    if (numbers.length <= 6) return numbers.replace(/(\d{3})(\d)/, '$1.$2');
    if (numbers.length <= 9) return numbers.replace(/(\d{3})(\d{3})(\d)/, '$1.$2.$3');
    
    return numbers.replace(/(\d{3})(\d{3})(\d{3})(\d)/, '$1.$2.$3-$4');
  }
  
  /**
   * Remove formatação do CPF
   * @param {string} value - CPF formatado
   * @returns {string} CPF apenas com números
   */
  normalizeCPF(value) {
    if (!value) return '';
    return value.replace(/\D/g, '');
  }
  
  /**
   * Valida CPF
   * @param {string} cpf - CPF a validar
   * @returns {boolean} True se válido
   */
  validateCPF(cpf) {
    const numbers = this.normalizeCPF(cpf);
    
    if (numbers.length !== 11) return false;
    
    // Verifica se todos os dígitos são iguais
    if (/^(\d)\1+$/.test(numbers)) return false;
    
    // Validação dos dígitos verificadores
    let sum = 0;
    for (let i = 0; i < 9; i++) {
      sum += parseInt(numbers.charAt(i)) * (10 - i);
    }
    
    let digit = 11 - (sum % 11);
    if (digit >= 10) digit = 0;
    if (digit !== parseInt(numbers.charAt(9))) return false;
    
    sum = 0;
    for (let i = 0; i < 10; i++) {
      sum += parseInt(numbers.charAt(i)) * (11 - i);
    }
    
    digit = 11 - (sum % 11);
    if (digit >= 10) digit = 0;
    if (digit !== parseInt(numbers.charAt(10))) return false;
    
    return true;
  }
  
  /**
   * Formata CEP (00000-000)
   * @param {string} value - CEP sem formatação
   * @returns {string} CEP formatado
   */
  formatCEP(value) {
    if (!value) return '';
    
    const numbers = value.replace(/\D/g, '');
    
    if (numbers.length === 0) return '';
    if (numbers.length <= 5) return numbers;
    
    return numbers.replace(/(\d{5})(\d)/, '$1-$2');
  }
  
  /**
   * Remove formatação do CEP
   * @param {string} value - CEP formatado
   * @returns {string} CEP apenas com números
   */
  normalizeCEP(value) {
    if (!value) return '';
    return value.replace(/\D/g, '');
  }
  
  /**
   * Formata Telefone ((00) 00000-0000 ou (00) 0000-0000)
   * @param {string} value - Telefone sem formatação
   * @returns {string} Telefone formatado
   */
  formatPhone(value) {
    if (!value) return '';
    
    const numbers = value.replace(/\D/g, '');
    
    if (numbers.length === 0) return '';
    if (numbers.length <= 2) return numbers;
    if (numbers.length <= 6) return numbers.replace(/(\d{2})(\d)/, '($1) $2');
    if (numbers.length <= 10) {
      return numbers.replace(/(\d{2})(\d{4})(\d)/, '($1) $2-$3');
    }
    
    // Telefone com 11 dígitos (celular)
    return numbers.replace(/(\d{2})(\d{5})(\d)/, '($1) $2-$3');
  }
  
  /**
   * Remove formatação do telefone
   * @param {string} value - Telefone formatado
   * @returns {string} Telefone apenas com números
   */
  normalizePhone(value) {
    if (!value) return '';
    return value.replace(/\D/g, '');
  }
  
  /**
   * Normaliza texto (remove acentos, lowercase, etc.)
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
   * Formata valor baseado no tipo de campo
   * @param {string} value - Valor a formatar
   * @param {string} fieldType - Tipo de campo (cnpj, cpf, cep, telefone)
   * @returns {string} Valor formatado
   */
  formatByType(value, fieldType) {
    if (!value) return '';
    
    switch (fieldType) {
      case 'cnpj':
        return this.formatCNPJ(value);
      case 'cpf':
      case 'responsavelCpf':
        return this.formatCPF(value);
      case 'cep':
        return this.formatCEP(value);
      case 'telefone':
        return this.formatPhone(value);
      default:
        return value;
    }
  }
  
  /**
   * Normaliza valor baseado no tipo de campo
   * @param {string} value - Valor a normalizar
   * @param {string} fieldType - Tipo de campo
   * @returns {string} Valor normalizado
   */
  normalizeByType(value, fieldType) {
    if (!value) return '';
    
    switch (fieldType) {
      case 'cnpj':
        return this.normalizeCNPJ(value);
      case 'cpf':
      case 'responsavelCpf':
        return this.normalizeCPF(value);
      case 'cep':
        return this.normalizeCEP(value);
      case 'telefone':
        return this.normalizePhone(value);
      default:
        return value;
    }
  }
}

// Exporta instância singleton
const formatter = new Formatter();

if (typeof window !== 'undefined') {
  window.Formatter = Formatter;
  window.formatter = formatter;
}

// Exporta para módulos
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { Formatter, formatter };
}
