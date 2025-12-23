/**
 * Options Page - LicitaIA
 * Página de configurações da extensão
 */

// URL da API fixa no código
const API_BASE_URL = 'https://n8n-webhook.gestgo.com.br/webhook';

document.addEventListener('DOMContentLoaded', async () => {
  await loadLicenseStatus();
  await loadCompanyProfile();
  setupEventListeners();
  setupFormatters();
  initializeTheme(); // Inicializa tema
  
  // Se houver hash #autofill, rola até a seção de autofill
  if (window.location.hash === '#autofill') {
    setTimeout(() => {
      const autofillSection = document.getElementById('autofill-section');
      if (autofillSection) {
        autofillSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        // Adiciona um destaque visual temporário
        autofillSection.style.transition = 'background-color 0.3s';
        autofillSection.style.backgroundColor = '#e0f2fe';
        setTimeout(() => {
          autofillSection.style.backgroundColor = '';
        }, 2000);
      }
    }, 300);
  }
});

/**
 * Inicializa sistema de tema dark/claro
 */
let currentTheme = 'light';

async function initializeTheme() {
  const themeToggle = document.getElementById('theme-toggle');
  const themeIcon = document.getElementById('theme-icon');
  
  if (!themeToggle || !themeIcon) {
    console.warn('Elementos de tema não encontrados');
    return;
  }
  
  // Carrega tema salvo
  try {
    const result = await chrome.storage.local.get(['theme']);
    if (result.theme) {
      currentTheme = result.theme;
    } else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      currentTheme = prefersDark ? 'dark' : 'light';
    }
    applyTheme(currentTheme);
  } catch (error) {
    console.error('Erro ao carregar tema:', error);
  }
  
  // Event listener para toggle
  themeToggle.addEventListener('click', async () => {
    currentTheme = currentTheme === 'light' ? 'dark' : 'light';
    applyTheme(currentTheme);
    await chrome.storage.local.set({ theme: currentTheme });
  });
}

/**
 * Aplica tema ao documento
 */
function applyTheme(theme) {
  const themeIcon = document.getElementById('theme-icon');
  
  if (theme === 'dark') {
    document.body.classList.add('dark');
    if (themeIcon) {
      themeIcon.textContent = '☀️';
    }
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
      themeToggle.title = 'Alternar para tema claro';
    }
  } else {
    document.body.classList.remove('dark');
    if (themeIcon) {
      themeIcon.textContent = '🌙';
    }
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
      themeToggle.title = 'Alternar para tema escuro';
    }
  }
}

/**
 * Carrega status da licença
 */
async function loadLicenseStatus() {
  try {
    const result = await chrome.storage.local.get(['licenseKey', 'licenseValid', 'licenseExpires']);
    
    const licenseKey = result.licenseKey || '';
    const isValid = result.licenseValid || false;
    const expires = result.licenseExpires || null;
    
    // Preenche campo se houver chave
    const keyInput = document.getElementById('license-key');
    if (keyInput) {
      keyInput.value = licenseKey;
    }
    
    // Atualiza status
    const statusEl = document.getElementById('license-status');
    const expiresEl = document.getElementById('license-expires');
    
    if (statusEl) {
      if (isValid) {
        statusEl.textContent = '✅ Licença Ativa';
        statusEl.style.color = '#10B981';
      } else {
        statusEl.textContent = '❌ Licença Não Ativada';
        statusEl.style.color = '#EF4444';
      }
    }
    
    if (expiresEl) {
      if (expires) {
        const expiresDate = new Date(expires);
        expiresEl.textContent = expiresDate.toLocaleDateString('pt-BR');
      } else {
        expiresEl.textContent = '-';
      }
    }
  } catch (error) {
    console.error('Erro ao carregar status da licença:', error);
  }
}

/**
 * Configura event listeners
 */
function setupEventListeners() {
  const licenseForm = document.getElementById('license-form');
  if (licenseForm) {
    licenseForm.addEventListener('submit', handleLicenseSave);
  }
  
  const companyForm = document.getElementById('company-form');
  if (companyForm) {
    companyForm.addEventListener('submit', handleCompanySave);
  }
}

/**
 * Valida chave de licença
 * Nota: Em produção, isso deve validar com um servidor
 */
async function validateLicenseKey(key) {
  // Remove espaços e converte para maiúsculas
  const cleanKey = key.trim().toUpperCase();
  
  // Validação básica de formato (ajuste conforme necessário)
  // Exemplo: deve ter pelo menos 20 caracteres e conter letras e números
  if (cleanKey.length < 20) {
    return { valid: false, error: 'Chave de licença muito curta' };
  }
  
  // Aqui você pode adicionar validação com servidor:
  // const response = await fetch('https://seu-servidor.com/validate-license', {
  //   method: 'POST',
  //   body: JSON.stringify({ key: cleanKey })
  // });
  // const result = await response.json();
  // return result;
  
  // Por enquanto, validação simples (substitua por validação real)
  // Exemplo: chave deve começar com "LICITAIA-" ou "LICITAAI-"
  if (!cleanKey.startsWith('LICITAIA-') && !cleanKey.startsWith('LICITAAI-')) {
    return { valid: false, error: 'Formato de chave inválido. Deve começar com LICITAIA- ou LICITAAI-' };
  }
  
  // Simula validação bem-sucedida
  // Em produção, isso deve vir do servidor
  return {
    valid: true,
    expires: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString() // 1 ano a partir de agora
  };
}

/**
 * Processa salvamento da chave de licença
 */
async function handleLicenseSave(e) {
  e.preventDefault();
  
  const licenseKey = document.getElementById('license-key').value.trim();
  const successMsg = document.getElementById('license-success-message');
  const errorMsg = document.getElementById('license-error-message');
  
  // Esconde mensagens anteriores
  if (successMsg) successMsg.style.display = 'none';
  if (errorMsg) errorMsg.style.display = 'none';
  
  if (!licenseKey) {
    if (errorMsg) {
      errorMsg.textContent = '❌ Por favor, informe a chave de licença';
      errorMsg.style.display = 'block';
    }
    return;
  }
  
  try {
    // Valida chave
    const validation = await validateLicenseKey(licenseKey);
    
    if (!validation.valid) {
      if (errorMsg) {
        errorMsg.textContent = `❌ ${validation.error || 'Chave de licença inválida'}`;
        errorMsg.style.display = 'block';
      }
      return;
    }
    
    // Salva licença
    await chrome.storage.local.set({
      licenseKey: licenseKey,
      licenseValid: true,
      licenseExpires: validation.expires
    });
    
    // Atualiza display
    await loadLicenseStatus();
    
    // Mostra sucesso
    if (successMsg) {
      successMsg.style.display = 'block';
      setTimeout(() => {
        successMsg.style.display = 'none';
      }, 3000);
    }
    
    // Notifica service worker para atualizar status
    chrome.runtime.sendMessage({ type: 'LICENSE_UPDATED' });
    
  } catch (error) {
    console.error('Erro ao validar licença:', error);
    if (errorMsg) {
      errorMsg.textContent = '❌ Erro ao validar licença: ' + error.message;
      errorMsg.style.display = 'block';
    }
  }
}

/**
 * Configura formatadores automáticos
 */
function setupFormatters() {
  // Formatação de CNPJ
  const cnpjInput = document.getElementById('cnpj');
  if (cnpjInput) {
    cnpjInput.addEventListener('input', (e) => {
      e.target.value = formatCNPJ(e.target.value);
    });
  }
  
  // Formatação de CPF
  const cpfInput = document.getElementById('responsavel-cpf');
  if (cpfInput) {
    cpfInput.addEventListener('input', (e) => {
      e.target.value = formatCPF(e.target.value);
    });
  }
  
  // Formatação de CEP
  const cepInput = document.getElementById('cep');
  if (cepInput) {
    cepInput.addEventListener('input', (e) => {
      e.target.value = formatCEP(e.target.value);
    });
  }
  
  // Formatação de Telefone
  const telefoneInput = document.getElementById('telefone');
  if (telefoneInput) {
    telefoneInput.addEventListener('input', (e) => {
      e.target.value = formatPhone(e.target.value);
    });
  }
}

/**
 * Formata CNPJ
 */
function formatCNPJ(value) {
  const numbers = value.replace(/\D/g, '');
  if (numbers.length <= 14) {
    return numbers
      .replace(/(\d{2})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1/$2')
      .replace(/(\d{4})(\d)/, '$1-$2');
  }
  return value;
}

/**
 * Formata CPF
 */
function formatCPF(value) {
  const numbers = value.replace(/\D/g, '');
  if (numbers.length <= 11) {
    return numbers
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1-$2');
  }
  return value;
}

/**
 * Formata CEP
 */
function formatCEP(value) {
  const numbers = value.replace(/\D/g, '');
  if (numbers.length <= 8) {
    return numbers.replace(/(\d{5})(\d)/, '$1-$2');
  }
  return value;
}

/**
 * Formata Telefone
 */
function formatPhone(value) {
  const numbers = value.replace(/\D/g, '');
  if (numbers.length <= 10) {
    return numbers.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d)/, '$1-$2');
  } else if (numbers.length <= 11) {
    return numbers.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2');
  }
  return value;
}

/**
 * Carrega perfil da empresa
 */
async function loadCompanyProfile() {
  try {
    const result = await chrome.storage.local.get(['companyProfile']);
    const profile = result.companyProfile || {};
    
    // Preenche campos básicos
    if (profile.cnpj) document.getElementById('cnpj').value = profile.cnpj;
    if (profile.razaoSocial) document.getElementById('razao-social').value = profile.razaoSocial;
    if (profile.nomeFantasia) document.getElementById('nome-fantasia').value = profile.nomeFantasia;
    
    // Preenche endereço
    if (profile.endereco) {
      const end = profile.endereco;
      if (end.logradouro) document.getElementById('logradouro').value = end.logradouro;
      if (end.numero) document.getElementById('numero').value = end.numero;
      if (end.complemento) document.getElementById('complemento').value = end.complemento;
      if (end.bairro) document.getElementById('bairro').value = end.bairro;
      if (end.cidade) document.getElementById('cidade').value = end.cidade;
      if (end.uf) document.getElementById('uf').value = end.uf;
      if (end.cep) document.getElementById('cep').value = end.cep;
    }
    
    // Preenche responsável legal
    if (profile.responsavelLegal) {
      const resp = profile.responsavelLegal;
      if (resp.nome) document.getElementById('responsavel-nome').value = resp.nome;
      if (resp.cpf) document.getElementById('responsavel-cpf').value = resp.cpf;
      if (resp.cargo) document.getElementById('responsavel-cargo').value = resp.cargo;
    }
    
    // Preenche contato
    if (profile.contato) {
      const cont = profile.contato;
      if (cont.email) document.getElementById('email').value = cont.email;
      if (cont.telefone) document.getElementById('telefone').value = cont.telefone;
    }
  } catch (error) {
    console.error('Erro ao carregar perfil da empresa:', error);
  }
}

/**
 * Processa salvamento dos dados da empresa
 */
async function handleCompanySave(e) {
  e.preventDefault();
  
  const successMsg = document.getElementById('company-success-message');
  const errorMsg = document.getElementById('company-error-message');
  
  // Esconde mensagens anteriores
  if (successMsg) successMsg.style.display = 'none';
  if (errorMsg) errorMsg.style.display = 'none';
  
  try {
    // Monta estrutura de dados
    const profile = {
      cnpj: document.getElementById('cnpj').value.trim(),
      razaoSocial: document.getElementById('razao-social').value.trim(),
      nomeFantasia: document.getElementById('nome-fantasia').value.trim(),
      endereco: {
        logradouro: document.getElementById('logradouro').value.trim(),
        numero: document.getElementById('numero').value.trim(),
        complemento: document.getElementById('complemento').value.trim(),
        bairro: document.getElementById('bairro').value.trim(),
        cidade: document.getElementById('cidade').value.trim(),
        uf: document.getElementById('uf').value.trim(),
        cep: document.getElementById('cep').value.trim()
      },
      responsavelLegal: {
        nome: document.getElementById('responsavel-nome').value.trim(),
        cpf: document.getElementById('responsavel-cpf').value.trim(),
        cargo: document.getElementById('responsavel-cargo').value.trim()
      },
      contato: {
        email: document.getElementById('email').value.trim(),
        telefone: document.getElementById('telefone').value.trim()
      }
    };
    
    // Validações básicas
    if (!profile.cnpj) {
      if (errorMsg) {
        errorMsg.textContent = '❌ Por favor, informe o CNPJ';
        errorMsg.style.display = 'block';
      }
      return;
    }
    
    if (!profile.razaoSocial) {
      if (errorMsg) {
        errorMsg.textContent = '❌ Por favor, informe a Razão Social';
        errorMsg.style.display = 'block';
      }
      return;
    }
    
    // Salva no storage
    await chrome.storage.local.set({ companyProfile: profile });
    
    // Mostra sucesso
    if (successMsg) {
      successMsg.style.display = 'block';
      setTimeout(() => {
        successMsg.style.display = 'none';
      }, 3000);
    }
    
  } catch (error) {
    console.error('Erro ao salvar:', error);
    if (errorMsg) {
      errorMsg.textContent = '❌ Erro ao salvar: ' + error.message;
      errorMsg.style.display = 'block';
    }
  }
}
