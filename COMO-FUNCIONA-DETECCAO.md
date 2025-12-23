# Como Funciona a Detecção de Editais

## Visão Geral

O sistema detecta editais de duas formas principais:
1. **PDF direto** - Quando a página é um PDF ou há um link para PDF
2. **HTML** - Quando o edital está na própria página HTML

## Fluxo de Detecção

### 1. Detecção Inicial

Quando você abre uma página, o `edital-detector.js` é executado e tenta detectar um edital:

```javascript
async detect() {
  // 1. Verifica se é PDF direto
  if (isPDFPage()) {
    extraiPDF();
  }
  
  // 2. Verifica se há link de PDF para baixar
  const pdfUrl = getPDFUrl();
  if (pdfUrl) {
    baixaEExtraiPDF(pdfUrl);
  }
  
  // 3. Verifica se é HTML com palavras-chave
  if (isEditalHTML()) {
    extraiHTML();
  }
}
```

### 2. Detecção de Links de PDF

O sistema procura por PDFs de várias formas:

#### a) Links com `.pdf` na URL
```html
<a href="/editais/edital.pdf">Baixar Edital</a>
```

#### b) Botões com atributo `download`
```html
<a href="/editais/edital.pdf" download>Download</a>
```

#### c) Links por texto (PNCP, ComprasNet, etc)
Procura por links com texto como:
- "Baixar"
- "Download" 
- "Visualizar"
- "Edital"
- "PDF"
- "Documento"

```html
<a href="/api/documento/123">Baixar Edital</a>
```

#### d) URLs que provavelmente retornam PDF
Mesmo sem extensão `.pdf`, detecta URLs com padrões como:
- `/download`
- `/visualizar`
- `/documento`
- `/edital`
- `/pdf`
- `content-type=application/pdf`

### 3. Download e Extração

Quando encontra um link de PDF:

1. **Tenta extrair diretamente da URL**
   ```javascript
   extractTextFromPDF(pdfUrl)
   ```

2. **Se falhar, baixa o arquivo primeiro**
   ```javascript
   const response = await fetch(pdfUrl);
   const arrayBuffer = await response.arrayBuffer();
   extractTextFromPDFBuffer(arrayBuffer);
   ```

3. **Normaliza o texto extraído**
   - Remove URLs
   - Remove duplicatas
   - Normaliza números
   - Remove linhas vazias excessivas

### 4. Casos Especiais

#### PNCP (Portal Nacional de Contratações Públicas)

No PNCP, o edital geralmente está em:
- Um botão "Visualizar" ou "Baixar"
- Um link que não tem `.pdf` na URL
- Um endpoint que retorna PDF dinamicamente

O sistema detecta esses casos procurando por:
- Texto do botão/link
- Padrões de URL comuns do PNCP
- Elementos com classes específicas (se necessário)

#### ComprasNet

Similar ao PNCP, mas com padrões próprios.

## Exemplo Prático - PNCP

1. Você abre uma página do PNCP com um edital
2. O detector procura por links/botões de download
3. Encontra: `<a href="/api/documentos/12345">Visualizar Edital</a>`
4. O sistema:
   - Detecta que é um link de download (pelo texto "Visualizar Edital")
   - Baixa o arquivo via `fetch()`
   - Extrai o texto usando PDF.js
   - Normaliza o texto
   - Envia para análise

## Logs para Debug

Para ver o que está acontecendo, abra o Console do navegador (F12):

```
PDF detectado em link de download: https://pncp.gov.br/api/documentos/12345
Link de download detectado: https://pncp.gov.br/api/documentos/12345 Texto: visualizar edital
Extraindo PDF: 25%
Extraindo PDF: 50%
PDF extraído: 45 páginas em 2.3s
```

## Melhorias Futuras

- Detecção específica por portal (PNCP, ComprasNet, etc)
- Suporte para autenticação/sessão
- Detecção de PDFs em iframes
- Cache de PDFs baixados
