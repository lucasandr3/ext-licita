# Ícones da Extensão

Este diretório deve conter os ícones da extensão Chrome.

## Tamanhos Necessários

Você precisa criar três tamanhos de ícone:

- **icon16.png** - 16x16 pixels (usado na barra de ferramentas)
- **icon48.png** - 48x48 pixels (usado na página de gerenciamento de extensões)
- **icon128.png** - 128x128 pixels (usado na Chrome Web Store)

## Como Gerar os Ícones

### Opção 1: Gerador Web (Mais Fácil) ⭐

1. Abra `scripts/generate-icons-simple.html` no navegador
2. Escolha:
   - **Material Icon**: Digite o nome (ex: `description`, `gavel`)
   - **SVG Customizado**: Cole seu SVG
3. Clique em "Gerar Ícones"
4. Clique em "Baixar Ícones"
5. Coloque os arquivos aqui neste diretório

### Opção 2: Script Node.js

```bash
# Instale dependências
npm install sharp

# Gere do Material Icon
node scripts/generate-icons.js material description

# Ou de um SVG
node scripts/generate-icons.js svg ./meu-icone.svg
```

### Opção 3: Geradores Online

- [RealFaviconGenerator](https://realfavicongenerator.net/)
- [Favicon.io](https://favicon.io/)
- [Canva](https://www.canva.com/)

## Especificações

- **Formato**: PNG com transparência
- **Estilo**: Moderno, relacionado a licitações/editais
- **Cores**: Sugestão de usar tons de azul (#4A90E2) para combinar com o tema da extensão

## Ícones Material Sugeridos

- `description` - Documento/texto
- `gavel` - Martelo (justiça/licitação)
- `file_document` - Arquivo
- `assignment` - Tarefa/documento
- `article` - Artigo/documento

Ver todos: https://fonts.google.com/icons

## Placeholder Temporário

A extensão funcionará mesmo sem os ícones, mas o Chrome mostrará um ícone padrão.

Para testar rapidamente, você pode criar imagens simples de 16x16, 48x48 e 128x128 pixels com qualquer cor sólida.

