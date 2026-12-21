# 🏗️ Architecture - BarberPro

## Visão Geral

Sistema full-stack de gestão para barbearias, separado em três blocos: SPA React (`client/`), API REST Express (`server/`) e PostgreSQL (`database/`). O backend organiza cada domínio em `routes → controllers → services → repositories`, com acesso ao banco via pool do `pg`.

---

## Stack Tecnológico

### Frontend

- **React 19** com **Vite 8**
- **Tailwind CSS 4** para estilização
- **React Router DOM 7** para navegação
- **Axios** para requisições HTTP
- **Zustand 5** para estado global (autenticação)
- **Recharts** para os gráficos do módulo financeiro
- **date-fns** para manipulação de datas
- **vite-plugin-pwa** para o manifest e service worker

### Backend

- **Node.js** com **Express 5**
- **PostgreSQL** via `pg` (SQL puro, sem ORM)
- **JWT** (`jsonwebtoken`) para autenticação
- **bcryptjs** para hash de senhas
- **Winston** para logs estruturados
- **Swagger** (`swagger-jsdoc` + `swagger-ui-express`) em `/api-docs`
- **cors** com allowlist e **express-rate-limit** nas rotas de autenticação

### Infraestrutura

- **Vercel** para o frontend
- **Render** para a API
- **Neon** para o PostgreSQL em produção

---

## Estrutura de Diretórios

```text
BarberPro/
├── client/
│   └── src/
│       ├── components/      # Layout, Header, Sidebar, ProtectedRoute, Skeleton...
│       ├── pages/           # Login, Register, Dashboard, Appointments, Clients...
│       ├── services/        # Chamadas à API (axios)
│       ├── store/           # Zustand (useAuthStore)
│       ├── App.jsx          # Rotas
│       └── main.jsx         # Entry point
├── server/
│   └── src/
│       ├── config/          # logger (Winston), swagger
│       ├── controllers/     # Lógica HTTP (req/res)
│       ├── services/        # Regras de negócio
│       ├── repositories/    # SQL / acesso ao banco
│       ├── middlewares/     # auth, error handling
│       ├── routes/          # Definição das rotas
│       ├── database/        # Pool PostgreSQL
│       └── server.js        # Entry point
├── database/
│   └── schema.sql           # Schema do PostgreSQL
├── docs/                    # Documentação técnica
├── README.md
└── CONTRIBUTING.md
```

---

## Fluxo de Dados

```mermaid
graph LR
    A["Cliente React<br/>Vite + Tailwind"] -->|"HTTP/REST + JWT"| B["API Express"]
    B -->|"SQL parametrizado"| C[("PostgreSQL")]
    B -->|"Token JWT"| A
```

### Agendamento de horário

1. Cliente autenticado seleciona serviço, barbeiro, data e hora.
2. Frontend envia `POST /appointments` com o token JWT.
3. `authMiddleware` valida o token e injeta `req.userId`.
4. `appointmentService` verifica disponibilidade no repositório.
5. Repositório insere o agendamento e busca os detalhes completos.
6. Service monta a URL `wa.me` com os dados do agendamento.
7. Frontend recebe o agendamento e o link do WhatsApp.

---

## Camadas da Arquitetura

```mermaid
graph LR
    R["Routes"] --> CT["Controllers"]
    CT --> S["Services"]
    S --> RP["Repositories"]
    RP --> P[("pg Pool")]
    P --> DB[("PostgreSQL")]
```

### 1. Routes

- Define método, caminho e middlewares de cada endpoint.
- Protege grupos inteiros com `router.use(authMiddleware)`.
- Concentra os comentários Swagger.

### 2. Controllers

- Recebem a requisição HTTP.
- Extraem `params`, `body` e dados do token.
- Chamam os services e devolvem a resposta com status code.
- Encaminham erros para o middleware central (`next(error)`).

### 3. Services

- Contêm as regras de negócio.
- Exemplos: verificar conflito de horário, calcular comissões, impedir exclusão de cliente com histórico, gerar URL do WhatsApp.

### 4. Repositories

- Único ponto de acesso ao banco.
- Executam SQL parametrizado com `pool.query`.
- Retornam dados brutos.

### 5. Middleware Layer

- `authMiddleware`: valida o JWT e popula `req.userId` e `req.userRole`.
- `errorMiddleware`: mapeia erros para status HTTP, registra via Winston e oculta detalhes em produção.

---

## Padrões de Design

### Repository Pattern

O acesso ao banco fica isolado em `repositories/`, mantendo services testáveis e as queries centralizadas.

### Separação em camadas

Controllers não executam SQL; repositories não conhecem HTTP. Cada camada tem uma responsabilidade única.

---

## Segurança (estado atual)

- **Autenticação:** JWT assinado com `JWT_SECRET`, expiração de 7 dias.
- **Senhas:** bcrypt com 10 rounds.
- **Armazenamento do token (frontend):** `localStorage` (`@BarberPro:token`).
- **Autorização:** RBAC no backend via `authorizeRole(...roles)` (aplicado após o `authMiddleware`), além da restrição de rotas por perfil no frontend (`ProtectedRoute`). Clientes só acessam os próprios agendamentos; listagens e mutações administrativas exigem `barber`/`admin`.
- **CORS:** allowlist configurável por `CORS_ORIGIN`.
- **Rate limiting:** aplicado às rotas de `/auth`.
- **SQL injection:** queries parametrizadas em toda a camada de repositories.

---

## Deploy

- **Frontend:** Vercel (build `vite build` em `client/`).
- **Backend:** Render (Node, `npm start` em `server/`).
- **Banco:** Neon PostgreSQL (conexão via `DATABASE_URL` com SSL).

As variáveis de ambiente são configuradas nos painéis de cada serviço; nenhum segredo é versionado no repositório.
