# LIA Imobi — Plataforma Imobiliária Digital (Pernambuco)

Plataforma imobiliária desenvolvida em **Next.js (App Router) + TypeScript + Tailwind CSS + Prisma**.

## Funcionalidades
- **Área de Imóveis (Split View + Mapa):** Listagem sincronizada com mapa interativo focada em **Recife, Olinda, Paulista, Igarassu e Abreu e Lima** (endereços reais de Pernambuco, fotos, condomínio, IPTU e filtros rápidos/avançados).
- **Cadastro & Autenticação 2FA:** Login com Google OAuth ou E-mail/Senha e autenticação em duas etapas por código OTP enviado no e-mail.
- **Captação ("Anuncie seu Imóvel"):** Proprietários autenticados podem enviar imóveis para venda ou locação para a fila de aprovação administrativa.
- **Blog PE (Scraper):** Coleta automática de notícias e lançamentos de portais e construtoras de Pernambuco (`JC Online / NE10`, `Folha de PE`, `Moura Dubeux`, `ADEMI-PE`) com crédito e link para a fonte original.
- **Área Administrativa com Hierarquia Estrita:**
  - Conta teste pré-cadastrada: `contateste@gmail.com` / `oquartodasideias` (Diretor Geral — Nível 1).
  - Criação dinâmica de novos cargos hierárquicos combinando nível e permissões granulares.

## Rodar localmente
```bash
npm install
npx prisma db push
npm run dev
```

## Deploy no Render
O repositório inclui `render.yaml` (Blueprint). Ao conectar o repositório no Render, o banco SQLite é inicializado e populado automaticamente no boot (`ensureSeeded()`).
