/**
 * Onboarding Wizard - LicitaIA
 * Gerencia o fluxo de primeiro uso
 */

let currentStep = 1;
const totalSteps = 4;

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
  initializeOnboarding();
  setupEventListeners();
  updateProgress();
});

/**
 * Inicializa o onboarding
 */
function initializeOnboarding() {
  // Verifica se já completou onboarding
  chrome.storage.local.get(['onboardingCompleted'], (result) => {
    if (result.onboardingCompleted) {
      // Redireciona para a extensão
      window.close();
    }
  });
}

/**
 * Configura event listeners
 */
function setupEventListeners() {
  // License form
  const licenseForm = document.getElementById('license-form-onboarding');
  if (licenseForm) {
    licenseForm.addEventListener('submit', handleLicenseSubmit);
  }

  // Company form
  const companyForm = document.getElementById('company-form-onboarding');
  if (companyForm) {
    companyForm.addEventListener('submit', handleCompanySubmit);
  }

  // CNPJ formatting
  const cnpjInput = document.getElementById('cnpj-onboarding');
  if (cnpjInput) {
    cnpjInput.addEventListener('input', formatCNPJ);
  }

  // Botão Começar (Step 1)
  const btnStart = document.getElementById('btn-start');
  if (btnStart) {
    btnStart.addEventListener('click', (e) => {
      e.preventDefault();
      nextStep();
    });
  }

  // Botão Voltar (Step 2)
  const btnBackStep2 = document.getElementById('btn-back-step2');
  if (btnBackStep2) {
    btnBackStep2.addEventListener('click', (e) => {
      e.preventDefault();
      previousStep();
    });
  }

  // Link pular licença (Step 2)
  const linkSkipLicense = document.getElementById('link-skip-license');
  if (linkSkipLicense) {
    linkSkipLicense.addEventListener('click', (e) => {
      e.preventDefault();
      skipToStep(4);
    });
  }

  // Botão Voltar (Step 3)
  const btnBackStep3 = document.getElementById('btn-back-step3');
  if (btnBackStep3) {
    btnBackStep3.addEventListener('click', (e) => {
      e.preventDefault();
      previousStep();
    });
  }

  // Link pular empresa (Step 3)
  const linkSkipCompany = document.getElementById('link-skip-company');
  if (linkSkipCompany) {
    linkSkipCompany.addEventListener('click', (e) => {
      e.preventDefault();
      nextStep();
    });
  }

  // Botão Finalizar (Step 4)
  const btnFinish = document.getElementById('btn-finish');
  if (btnFinish) {
    btnFinish.addEventListener('click', (e) => {
      e.preventDefault();
      finishOnboarding();
    });
  }
}

/**
 * Navega para próximo passo
 */
function nextStep() {
  if (currentStep < totalSteps) {
    currentStep++;
    showStep(currentStep);
    updateProgress();
  }
}

/**
 * Navega para passo anterior
 */
function previousStep() {
  if (currentStep > 1) {
    currentStep--;
    showStep(currentStep);
    updateProgress();
  }
}

/**
 * Pula para passo específico
 */
function skipToStep(step) {
  if (step >= 1 && step <= totalSteps) {
    currentStep = step;
    showStep(currentStep);
    updateProgress();
  }
}

/**
 * Mostra passo específico
 */
function showStep(step) {
  // Esconde todos os passos
  document.querySelectorAll('.wizard-step').forEach(el => {
    el.classList.remove('active');
  });

  // Mostra passo atual
  const currentStepEl = document.querySelector(`.wizard-step[data-step="${step}"]`);
  if (currentStepEl) {
    currentStepEl.classList.add('active');
  }

  // Atualiza indicadores de progresso
  document.querySelectorAll('.progress-step').forEach((el, index) => {
    const stepNum = index + 1;
    el.classList.remove('active', 'completed');
    
    if (stepNum === step) {
      el.classList.add('active');
    } else if (stepNum < step) {
      el.classList.add('completed');
      
      // Troca número por check icon
      const numberEl = el.querySelector('.step-number');
      if (numberEl && !numberEl.querySelector('.material-icons')) {
        numberEl.innerHTML = '<span class="material-icons" style="font-size: 16px;">check</span>';
      }
    } else {
      // Restaura número
      const numberEl = el.querySelector('.step-number');
      if (numberEl) {
        numberEl.textContent = stepNum;
      }
    }
  });
}

/**
 * Atualiza barra de progresso
 */
function updateProgress() {
  const progressFill = document.getElementById('progress-fill');
  if (progressFill) {
    const percentage = (currentStep / totalSteps) * 100;
    progressFill.style.width = `${percentage}%`;
  }
}

/**
 * Processa envio do formulário de licença
 */
async function handleLicenseSubmit(e) {
  e.preventDefault();
  
  const licenseKeyInput = document.getElementById('license-key-onboarding');
  const licenseKey = licenseKeyInput.value.trim();
  
  // Esconde mensagens anteriores
  hideAlert('license-error');
  hideAlert('license-success');
  
  if (!licenseKey) {
    showAlert('license-error', 'Por favor, informe a chave de licença');
    return;
  }
  
  try {
    // Valida licença
    const validation = await validateLicenseKey(licenseKey);
    
    if (!validation.valid) {
      showAlert('license-error', validation.error || 'Chave de licença inválida');
      return;
    }
    
    // Salva licença
    await chrome.storage.local.set({
      licenseKey: licenseKey.toUpperCase(),
      licenseValid: true,
      licenseExpires: validation.expires
    });
    
    // Mostra sucesso
    showAlert('license-success', 'Licença ativada com sucesso!');
    
    // Notifica service worker
    chrome.runtime.sendMessage({ type: 'LICENSE_UPDATED' });
    
    // Avança após delay
    setTimeout(() => {
      nextStep();
    }, 1500);
    
  } catch (error) {
    console.error('Erro ao validar licença:', error);
    showAlert('license-error', 'Erro ao validar licença: ' + error.message);
  }
}

/**
 * Valida chave de licença
 */
async function validateLicenseKey(key) {
  const cleanKey = key.trim().toUpperCase();
  
  if (cleanKey.length < 20) {
    return { valid: false, error: 'Chave de licença muito curta' };
  }
  
  // Aceita LICITAIA- ou LICITAAI-
  if (!cleanKey.startsWith('LICITAIA-') && !cleanKey.startsWith('LICITAAI-')) {
    return { valid: false, error: 'Formato de chave inválido' };
  }
  
  // Simula validação bem-sucedida
  // Em produção, isso deve vir do servidor
  return {
    valid: true,
    expires: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString() // 1 ano
  };
}

/**
 * Processa envio do formulário de empresa
 */
async function handleCompanySubmit(e) {
  e.preventDefault();
  
  const cnpjInput = document.getElementById('cnpj-onboarding');
  const emailInput = document.getElementById('email-onboarding');
  
  const cnpj = cnpjInput.value.trim();
  const email = emailInput.value.trim();
  
  // Valida campos
  if (!cnpj && !email) {
    nextStep(); // Permite pular se não preencheu nada
    return;
  }
  
  try {
    // Salva dados básicos
    await chrome.storage.local.set({
      companyData: {
        cnpj: cnpj,
        email: email,
        updatedAt: new Date().toISOString()
      }
    });
    
    // Mostra sucesso
    showAlert('company-success', 'Dados salvos com sucesso!');
    
    // Avança após delay
    setTimeout(() => {
      nextStep();
    }, 1200);
    
  } catch (error) {
    console.error('Erro ao salvar dados:', error);
    alert('Erro ao salvar dados: ' + error.message);
  }
}

/**
 * Formata CNPJ enquanto digita
 */
function formatCNPJ(e) {
  let value = e.target.value.replace(/\D/g, '');
  
  if (value.length <= 14) {
    value = value.replace(/^(\d{2})(\d)/, '$1.$2');
    value = value.replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3');
    value = value.replace(/\.(\d{3})(\d)/, '.$1/$2');
    value = value.replace(/(\d{4})(\d)/, '$1-$2');
  }
  
  e.target.value = value;
}

/**
 * Mostra alerta
 */
function showAlert(alertId, message) {
  const alert = document.getElementById(alertId);
  if (alert) {
    if (message) {
      const textEl = alert.querySelector('span:last-child');
      if (textEl) {
        textEl.textContent = message;
      }
    }
    alert.style.display = 'flex';
  }
}

/**
 * Esconde alerta
 */
function hideAlert(alertId) {
  const alert = document.getElementById(alertId);
  if (alert) {
    alert.style.display = 'none';
  }
}

/**
 * Finaliza onboarding
 */
async function finishOnboarding() {
  try {
    // Marca onboarding como completo
    await chrome.storage.local.set({
      onboardingCompleted: true,
      onboardingCompletedAt: new Date().toISOString()
    });
    
    // Abre a extensão
    const url = chrome.runtime.getURL('popup/popup-window.html');
    await chrome.tabs.create({ url, active: true });
    
    // Fecha a aba de onboarding
    window.close();
    
  } catch (error) {
    console.error('Erro ao finalizar onboarding:', error);
    alert('Erro ao finalizar configuração: ' + error.message);
  }
}

// Expor funções globalmente para uso inline no HTML
window.nextStep = nextStep;
window.previousStep = previousStep;
window.skipToStep = skipToStep;
window.finishOnboarding = finishOnboarding;

