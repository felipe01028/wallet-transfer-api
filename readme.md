# Wallet Transfer

Aplicação full-stack de carteira digital desenvolvida para praticar autenticação, modelagem relacional e consistência de dados em operações financeiras simultâneas.

A aplicação está em produção: [carteiradigital-dun.vercel.app](https://carteiradigital-dun.vercel.app)

> **Nota sobre o primeiro acesso:** a API está hospedada no plano gratuito do Render. Depois de alguns minutos sem uso, o servidor entra em hibernação e a primeira requisição leva cerca de 50 segundos para responder. Nas requisições seguintes o comportamento é normal.

## O que o projeto faz

* Cadastro e login de usuários com senha criptografada e autenticação via JWT.
* Acesso simultâneo em mais de um dispositivo com o saldo sincronizado no mesmo banco de dados.
* Depósitos e transferências entre carteiras executados dentro de transações atômicas (`prisma.$transaction`), garantindo que operações concorrentes não gerem saldo negativo ou inconsistências.
* Deploy completo com separação de variáveis de ambiente entre desenvolvimento e produção.

## Stack utilizada

**Backend**
* Node.js e TypeScript
* Fastify
* Prisma ORM
* PostgreSQL (hospedado no Neon)
* Deploy no Render

**Frontend**
* React e Vite
* TypeScript
* Deploy na Vercel

## Estrutura do repositório

O projeto está organizado em um monorepo com a API na raiz e a interface web em `/web`:

```text
wallet-transfer-api/
├── prisma/             # Schema do banco e migrations
├── src/
│   ├── routes/         # Rotas de autenticação e carteira
│   └── server.ts       # Inicialização do Fastify e CORS
└── web/                # Aplicação React + Vite
    └── src/
        └── services/   # Comunicação com a API via VITE_API_URL
```

## Como rodar localmente

Você vai precisar do Node.js instalado e de um banco PostgreSQL (pode ser local ou uma conta gratuita no Neon).

1. Clone o repositório e instale as dependências da API:

```bash
git clone https://github.com/felipe01028/wallet-transfer-api.git
cd wallet-transfer-api
npm install
```

2. Crie um arquivo `.env` na raiz com as suas credenciais:

```env
DATABASE_URL="sua_connection_string_postgresql"
JWT_SECRET="uma_chave_secreta_qualquer"
```

3. Gere o client do Prisma e inicie o servidor:

```bash
npx prisma generate
npx tsx src/server.ts
```

A API sobe por padrão em `http://localhost:3333` (é possível testar em `http://localhost:3333/health`).

4. Em outro terminal, suba o frontend:

```bash
cd web
npm install
npm run dev
```

## Variáveis de ambiente em produção

* **Render (API):** `DATABASE_URL`, `DATABASE_URL_POOLED` e `JWT_SECRET`.
* **Vercel (Web):** `VITE_API_URL` apontando para a URL pública da API no Render.

## Autor

Felipe Souza Corrêa