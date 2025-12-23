# LicitaIA - Extensão Chrome

Extensão Chrome Manifest V3 para análise inteligente de editais de licitação usando IA.

## Estrutura do Projeto

```
extensao/
├── manifest.json              # Configuração da extensão (MV3)
├── background/
│   └── service-worker.js      # Service worker (comunicação API, cache)
├── content/
│   └── edital-detector.js     # Content script (detecção e extração)
├── popup/
│   ├── popup.html             # Interface do popup
│   ├── popup.js               # Lógica do popup
│   └── popup.css              # Estilos do popup
├── utils/
│   ├── api-client.js          # Cliente para API n8n
│   ├── storage.js             # Gerenciamento do Chrome Storage
│   ├── hash.js                # Geração de hash SHA256
│   └── pdf-extractor.js       # Extração de texto de PDFs
└── assets/
    └── icons/                 # Ícones da extensão
```

## Funcionalidades

### ✅ Implementadas

- **Detecção de Editais**
  - Detecta PDFs (via URL e elementos embed/iframe)
  - Detecta HTML com palavras-chave de edital/licitação
  - Extração de texto de PDFs usando PDF.js
  - Limpeza de DOM para extração de HTML

- **Análise de Editais**
  - Comunicação com API n8n
  - Geração de hash SHA256 para cache
  - Interface popup com botão "Analisar Edital"
  - Exibição de resultados (resumo, documentos, prazos, alertas)

- **Perguntas Livres**
  - Área de perguntas no popup
  - Comunicação com API para respostas
  - Exibição de respostas formatadas

- **Cache Local**
  - Cache de análises no Chrome Storage
  - TTL configurável (padrão: 24 horas)
  - Reduz chamadas à API

### 🚧 Pendentes (Fora do Escopo Atual)

- Options page para configurações
- Autenticação e tokens JWT
- Detecção de formulários (autopreenchimento)
- Sidebar/modal injetado na página
- Ícones da extensão (ver assets/icons/README.md)

## Como Usar

### 1. Configurar API n8n

Antes de usar, configure a URL da API n8n:

1. Abra a página de opções da extensão (botão "Configurações" no popup)
2. Insira a URL da sua instância n8n (ex: `https://seu-n8n.com`)
3. Salve as configurações

### 2. Carregar Extensão no Chrome

1. Abra `chrome://extensions/`
2. Ative o "Modo do desenvolvedor" (canto superior direito)
3. Clique em "Carregar sem compactação"
4. Selecione a pasta `extensao/`

### 3. Usar a Extensão

1. Navegue até uma página com edital (PDF ou HTML)
2. A extensão detectará automaticamente
3. Clique no ícone da extensão
4. Clique em "Analisar Edital"
5. Aguarde a análise (pode levar alguns segundos)
6. Faça perguntas sobre o edital na área de perguntas

## Comunicação entre Componentes

```
┌─────────────────┐
│  Content Script │
│ (edital-detector)│
└────────┬────────┘
         │ Mensagem: EDITAL_DETECTED
         ▼
┌─────────────────┐
│ Service Worker  │
│ (background)    │
└────────┬────────┘
         │ Fetch API
         ▼
┌─────────────────┐
│   API n8n       │
└─────────────────┘
         │
         ▼
┌─────────────────┐
│     Popup       │
│  (popup.html)   │
└─────────────────┘
```

### Fluxo de Análise

1. **Content Script** detecta edital na página
2. Extrai texto (PDF.js para PDFs, limpeza DOM para HTML)
3. Gera hash SHA256 do conteúdo
4. Envia mensagem `EDITAL_DETECTED` para Service Worker
5. **Service Worker** recebe e armazena informações
6. **Popup** solicita análise via mensagem `ANALYZE_EDITAL`
7. **Service Worker** verifica cache local
8. Se não houver cache, faz requisição para API n8n
9. Armazena resultado no cache
10. Retorna resultado para Popup
11. **Popup** exibe resultados formatados

## Configuração da API n8n

A extensão espera os seguintes endpoints:

### POST /api/edital/analyze

**Request:**
```json
{
  "type": "edital_analysis",
  "content": "Texto do edital...",
  "hash": "sha256_hash",
  "question": "Pergunta opcional",
  "metadata": {
    "url": "https://...",
    "title": "Título",
    "type": "pdf|html",
    "timestamp": "2024-01-10T10:00:00Z"
  }
}
```

**Response:**
```json
{
  "success": true,
  "cached": false,
  "data": {
    "resumo_executivo": "...",
    "documentos_exigidos": [
      {
        "tipo": "CNPJ",
        "descricao": "CNPJ atualizado",
        "obrigatorio": true
      }
    ],
    "prazos": [
      {
        "evento": "Abertura de propostas",
        "data": "2024-01-15",
        "dias_restantes": 5
      }
    ],
    "alertas_risco": [
      {
        "tipo": "visita_tecnica",
        "severidade": "alta",
        "descricao": "Visita técnica obrigatória"
      }
    ]
  },
  "metadata": {
    "model_used": "gpt-4",
    "tokens_used": 1500,
    "processing_time": 2.3
  }
}
```

### POST /api/edital/question

**Request:**
```json
{
  "hash": "hash_do_edital",
  "question": "Qual o prazo para entrega?"
}
```

**Response:**
```json
{
  "success": true,
  "cached": true,
  "answer": "O prazo para entrega é de 30 dias...",
  "metadata": {
    "tokens_used": 200,
    "processing_time": 0.5
  }
}
```

## Dependências

- **PDF.js**: Carregado via CDN no content script
  - URL: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js`
  - Worker: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`

## Desenvolvimento

### Estrutura de Mensagens

**Content Script → Service Worker:**
- `EDITAL_DETECTED`: Notifica detecção de edital
- `GET_EDITAL_INFO`: Solicita informações do edital detectado

**Popup → Service Worker:**
- `ANALYZE_EDITAL`: Solicita análise de edital
- `ASK_QUESTION`: Faz pergunta sobre edital
- `GET_EDITAL_STATUS`: Obtém status do edital na aba atual

**Service Worker → Content Script:**
- Respostas às mensagens acima

## Próximos Passos

1. Criar ícones da extensão (ver `assets/icons/README.md`)
2. Implementar options page para configurações
3. Adicionar autenticação JWT
4. Implementar detecção de formulários
5. Adicionar sidebar/modal na página
6. Melhorar tratamento de erros
7. Adicionar testes

## Notas

- A extensão funciona offline para detecção, mas requer conexão para análise
- Cache local reduz chamadas à API
- PDF.js é carregado dinamicamente apenas quando necessário
- A extensão detecta automaticamente mudanças no DOM (SPAs)

