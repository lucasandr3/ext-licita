# Utilitários de Extração e Normalização

Este diretório contém utilitários especializados para extração e normalização de texto de editais.

## Arquivos

### pdf-extractor.js
Extração otimizada de texto de PDFs usando PDF.js.

**Características:**
- Processamento em chunks (10 páginas por vez)
- Limite de páginas configurável (padrão: 100)
- Limite de caracteres (padrão: 200k)
- Callback de progresso
- Timeout de 30 segundos
- Preserva estrutura de linhas

**Uso:**
```javascript
const text = await extractTextFromPDF(pdfUrl, {
  maxPages: 100,
  maxCharacters: 200000,
  onProgress: (progress) => console.log(`${progress.percentage}%`)
});
```

**Limites Recomendados:**
- **Páginas**: 50-100 (dependendo do tamanho)
- **Caracteres**: 150k-200k (otimizado para APIs de IA)
- **Timeout**: 30 segundos

### html-extractor.js
Extração limpa de texto de páginas HTML.

**Características:**
- Remove menus, headers, footers automaticamente
- Remove scripts, estilos, iframes
- Identifica conteúdo principal automaticamente
- Remove elementos decorativos pequenos
- Limite de caracteres configurável

**Uso:**
```javascript
const text = extractTextFromHTML({
  maxLength: 200000,
  removeHeaders: true,
  removeFooters: true,
  removeMenus: true
});
```

**Seletores Removidos:**
- `nav`, `header`, `footer`
- `.menu`, `.sidebar`, `.navbar`
- `script`, `style`, `iframe`, `embed`
- `.ad`, `.ads`, `.widget`
- Elementos com `[role="navigation"]`, `[role="banner"]`

**Seletores de Conteúdo Principal:**
- `main`, `article`, `[role="main"]`
- `.content`, `.conteudo`, `#content`
- `.edital`, `#edital`, `.documento`

### text-normalizer.js
Normalização robusta de texto para processamento por IA.

**Características:**
- Remove caracteres inválidos e de controle
- Normaliza espaços em branco
- Normaliza quebras de linha
- Remove linhas vazias excessivas
- Normaliza pontuação
- Remove URLs longas (opcional)
- Remove linhas duplicadas (opcional)
- Normaliza números e datas
- Validação de texto para IA

**Uso:**
```javascript
const normalized = normalizeText(text, {
  removeUrls: true,
  removeDuplicates: true,
  normalizeNumbers: true,
  maxEmptyLines: 2
});

const validation = validateTextForAI(normalized);
if (!validation.valid) {
  console.warn(validation.reason);
}
```

**Processos de Normalização:**
1. Remove caracteres inválidos (controle, Unicode problemático)
2. Normaliza espaços (tabs → espaços, múltiplos espaços → um)
3. Normaliza quebras de linha (máx 2 consecutivas)
4. Remove linhas vazias excessivas
5. Normaliza pontuação (espaços antes/depois)
6. Normaliza números e datas
7. Remove URLs longas (> 100 caracteres)
8. Remove linhas duplicadas (similaridade > 90%)

**Validação:**
- Mínimo: 50 caracteres
- Máximo: 500k caracteres
- Mínimo de conteúdo textual: 30 caracteres (sem espaços/pontuação)

## Limites e Recomendações

### Para PDFs
- **Páginas**: 50-100 páginas (PDFs muito grandes podem demorar)
- **Caracteres**: 150k-200k caracteres (ideal para APIs de IA)
- **Tempo**: ~1-2 segundos por 10 páginas

### Para HTML
- **Caracteres**: 150k-200k caracteres
- **Tempo**: < 1 segundo (processamento síncrono)

### Chunking
PDFs são processados em chunks de 10 páginas para:
- Não bloquear a UI
- Permitir progresso incremental
- Gerenciar memória melhor

## Performance

### PDFs Grandes
- Use `onProgress` para feedback ao usuário
- Considere processar apenas primeiras páginas se muito grande
- Timeout de 30s previne travamentos

### HTML
- Processamento é rápido (< 1s)
- Clone do DOM não afeta página original
- Remoção de elementos reduz tamanho significativamente

## Integração

Os utilitários são carregados dinamicamente no content script via `fetch` e `eval` para manter isolamento. Eles exportam funções globalmente (`window.*`) para uso no content script.

## Exemplo Completo

```javascript
// PDF
const pdfText = await extractTextFromPDF(pdfUrl, {
  maxPages: 100,
  maxCharacters: 200000
});
const normalized = normalizeText(pdfText);

// HTML
const htmlText = extractTextFromHTML({
  maxLength: 200000,
  removeHeaders: true,
  removeFooters: true,
  removeMenus: true
});
const normalized = normalizeText(htmlText);

// Validação
const validation = validateTextForAI(normalized);
if (validation.valid) {
  // Enviar para IA
}
```

