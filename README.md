# 💈 BarberPro

<h3 align="center">Uma plataforma completa para gerenciamento de barbearias.</h3>

<p align="center">
<img src="https://img.shields.io/badge/STATUS-EM%20DESENVOLVIMENTO-orange?style=for-the-badge" alt="Status"/>
<img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React"/>
<img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js"/>
<img src="https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL"/>
</p>

<p align="center">
<a href="https://obarberpro.vercel.app/">🌐 Aplicação</a> •
<a href="https://barberpro-agvh.onrender.com">⚡ API</a> •
<a href="#sobre-o-projeto">📖 Sobre</a> •
<a href="#funcionalidades">⚙️ Funcionalidades</a> •
<a href="#tecnologias">🛠 Tecnologias</a> •
<a href="#autor">👨‍💻 Autor</a>
</p>

---

<h2 align="center">🌐 Acesse o projeto</h2>

<table align="center">
  <tr>
    <th>Serviço</th>
    <th>Link</th>
  </tr>
  <tr>
    <td align="center">Frontend</td>
    <td align="center"><a href="https://obarberpro.vercel.app/">BarberPro</a></td>
  </tr>
  <tr>
    <td align="center">Backend / API</td>
    <td align="center"><a href="https://barberpro-agvh.onrender.com">API BarberPro</a></td>
  </tr>
</table>

---

## 📖 Sobre o projeto

O **BarberPro** é uma aplicação Full-Stack desenvolvida para facilitar o gerenciamento de barbearias, centralizando as principais operações do negócio em uma única plataforma.

A proposta é oferecer uma solução prática e intuitiva para administradores, barbeiros e clientes, permitindo organizar agendamentos, acompanhar serviços, gerenciar profissionais e controlar informações financeiras.

O projeto também busca aplicar boas práticas de desenvolvimento de software, envolvendo construção de interfaces, desenvolvimento de APIs REST, integração com banco de dados e arquitetura Full-Stack.

---

## ⚙️ Funcionalidades

### 📊 Dashboard administrativo

Painel centralizado para acompanhar as principais informações da barbearia, incluindo indicadores, agendamentos e dados financeiros, facilitando a visualização e a tomada de decisões.

### 📅 Agendamentos

Gerenciamento de agendamentos, permitindo selecionar serviços e profissionais, consultar horários disponíveis, realizar reservas, alterar ou cancelar horários e consultar o histórico de atendimentos.

### 👥 Clientes

Cadastro e gerenciamento de clientes, com acesso às informações pessoais, preferências e histórico de serviços e agendamentos realizados.

### 💈 Profissionais

Gerenciamento dos profissionais da barbearia, incluindo cadastro, serviços oferecidos, disponibilidade de horários e acompanhamento de comissões.

### 💰 Controle financeiro

Centralização das informações financeiras da barbearia, permitindo acompanhar entradas, faturamento, comissões, relatórios financeiros e fechamento de caixa.

### 🔔 Notificações

Sistema de notificações e lembretes relacionados aos agendamentos, auxiliando na organização dos atendimentos e na comunicação com os clientes.

### 📱 Interface e experiência do usuário

Interface moderna e responsiva, adaptada para diferentes dispositivos, com suporte a tema escuro e áreas específicas para administração e clientes.

---

## 📸 Demonstração

> Screenshots capturados em ambiente de desenvolvimento local com dados de demonstração criados por [`database/seed.sql`](./database/seed.sql). Durante a captura nenhum dado foi criado ou alterado.
>
> O deploy público contém dados de demonstração fictícios (`@barberpro.test`) para fins de avaliação.

### Autenticação

| Desktop | Mobile |
|---|---|
| ![Login Desktop](./docs/screenshots/login-desktop.png) | ![Login Mobile](./docs/screenshots/login-mobile.png) |
| Tela de login em desktop | Versão responsiva para smartphones |

### Painel administrativo (desktop)

| Dashboard | Agendamentos |
|---|---|
| ![Dashboard](./docs/screenshots/dashboard-desktop.png) | ![Agendamentos](./docs/screenshots/appointments-desktop.png) |
| Visão geral, indicadores e calendário mensal | Gestão de agendamentos e criação de novos horários |

| Clientes | Serviços |
|---|---|
| ![Clientes](./docs/screenshots/clients-desktop.png) | ![Serviços](./docs/screenshots/services-desktop.png) |
| Cadastro e listagem de clientes | Catálogo com descrição, preço e duração |

| Financeiro | Meu Perfil |
|---|---|
| ![Financeiro](./docs/screenshots/financial-desktop.png) | ![Perfil](./docs/screenshots/profile-desktop.png) |
| Faturamento, comissões e receita por forma de pagamento | Configurações do profissional com dados preenchidos |

### Mobile

| Dashboard | Agendamentos |
|---|---|
| ![Dashboard Mobile](./docs/screenshots/dashboard-mobile.png) | ![Agendamentos Mobile](./docs/screenshots/appointments-mobile.png) |
| Visão geral adaptada para 390×844 | Lista de agendamentos em layout responsivo |

---

## 🛠 Tecnologias

### Front-End

- [React](https://react.dev/) `19.2`
- [Vite](https://vite.dev/) `8.3`
- [Tailwind CSS](https://tailwindcss.com/) `4.3`
- [Zustand](https://zustand-demo.pmnd.rs/) `5.0` (estado global de autenticação)
- [React Router DOM](https://reactrouter.com/) `7.18`
- [Axios](https://axios-http.com/) `1.20`
- [Recharts](https://recharts.org/) `3.10` (gráficos do financeiro)
- [date-fns](https://date-fns.org/) `4.4`
- [vite-plugin-pwa](https://vite-pwa-org.netlify.app/) `1.3`

### Back-End

- [Node.js](https://nodejs.org/)
- [Express](https://expressjs.com/) `5.2`
- [pg](https://node-postgres.com/) `8.23` (driver PostgreSQL, sem ORM)
- [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken) `9.0` (JWT)
- [bcryptjs](https://github.com/dcodeIO/bcrypt.js) `3.0` (hash de senhas)
- [Winston](https://github.com/winstonjs/winston) `3.19` (logs)
- [Swagger](https://swagger.io/) `swagger-jsdoc 6.3` + `swagger-ui-express 5.0`
- [cors](https://github.com/expressjs/cors) `2.8`
- [express-rate-limit](https://github.com/express-rate-limit/express-rate-limit) `8.7`
- [dotenv](https://github.com/motdotla/dotenv) `18.0`

### Banco de dados

- [PostgreSQL](https://www.postgresql.org/) modelado em SQL puro (`database/schema.sql`), sem ORM ou migrations.

---

## 🏗 Arquitetura

```mermaid
graph LR
    A["Cliente React<br/>Vite + Tailwind"] -->|"HTTP/REST + JWT"| B["API Express"]
    B -->|"SQL parametrizado"| C[("PostgreSQL")]
    B -->|"Token JWT"| A
```

No backend, a API segue a separação em camadas:

```mermaid
graph LR
    R["Routes"] --> CT["Controllers"]
    CT --> S["Services"]
    S --> RP["Repositories"]
    RP --> P[("pg Pool")]
    P --> DB[("PostgreSQL")]
```

```text
BarberPro/
├── client/     → React + Vite + Tailwind (interface)
├── server/     → Express + PostgreSQL (API REST)
├── database/   → schema.sql (modelo relacional)
└── docs/       → documentação técnica
```

- **`client/`** — SPA em React, com rotas protegidas por perfil (`client`, `barber`, `admin`), estado de autenticação em Zustand e chamadas HTTP centralizadas em `src/services/`.
- **`server/`** — API REST em Express 5. Cada domínio (auth, users, services, appointments, barbers, financial) tem `routes → controllers → services → repositories`, com acesso ao banco via pool do `pg` e tratamento de erros centralizado.
- **`database/`** — schema relacional em SQL puro (tabelas, constraints, índices e relacionamentos).
- **`docs/`** — documentação técnica do projeto.

---

## 📋 Pré-requisitos

- Node.js 20.19+ (ou 22.12+) e npm 9+ — exigência do Vite 8
- PostgreSQL 14+ (local ou serviço como Neon, Supabase, Railway)
- Git

---

## 🚀 Como executar localmente

### 1. Clonar o repositório

```bash
git clone https://github.com/Dferreiraz/BarberPro.git
cd BarberPro
```

### 2. Configurar o banco de dados

Crie um banco PostgreSQL e aplique o schema:

```bash
psql -U seu_usuario -d barberpro -f database/schema.sql

# opcional: dados de demonstração (usuários fictícios @barberpro.test)
psql -U seu_usuario -d barberpro -f database/seed.sql
```

### 3. Configurar variáveis de ambiente

#### Backend (`server/`)

```bash
cp server/.env.example server/.env
# Edite server/.env com suas credenciais do banco e JWT_SECRET
```

#### Frontend (`client/`)

```bash
cp client/.env.example client/.env
# Edite client/.env apontando VITE_API_URL para o backend
# Produção: https://barberpro-agvh.onrender.com
# Local: http://localhost:3333
```

> No Windows (PowerShell), use `Copy-Item server\.env.example server\.env` no lugar de `cp`.

### 4. Instalar dependências

```bash
cd server && npm install
cd ../client && npm install
```

### 5. Executar em desenvolvimento

Terminal 1 — Backend:

```bash
cd server && npm run dev
# Servidor em http://localhost:3333
```

Terminal 2 — Frontend:

```bash
cd client && npm run dev
# Aplicação em http://localhost:5173
```

---

## 🔌 Endpoints da API

Base URL: `http://localhost:3333` (local) ou `https://barberpro-agvh.onrender.com` (produção).

| Método | Rota | Descrição | Auth |
|---|---|---|---|
| POST | `/auth/register` | Registrar usuário | Não |
| POST | `/auth/login` | Autenticar e obter token JWT | Não |
| GET | `/auth/me` | Validar token e retornar o usuário logado | Sim |
| POST | `/auth/forgot-password` | Solicitar código de recuperação de senha | Não |
| POST | `/auth/reset-password` | Redefinir senha com o código | Não |
| GET | `/users` | Listar usuários | Sim |
| GET | `/users/barbers` | Listar barbeiros | Sim |
| GET | `/users/clients` | Listar clientes | Sim |
| DELETE | `/users/:id` | Excluir usuário | Sim |
| POST | `/clients` | Cadastrar cliente pelo painel | Sim (barber/admin) |
| GET | `/services` | Listar serviços | Não |
| POST | `/services` | Criar serviço | Sim |
| PUT | `/services/:id` | Atualizar serviço | Sim |
| DELETE | `/services/:id` | Excluir serviço | Sim |
| GET | `/appointments` | Listar agendamentos | Sim |
| POST | `/appointments` | Criar agendamento (retorna link do WhatsApp) | Sim |
| PUT | `/appointments/:id` | Atualizar data, hora e observações | Sim |
| PATCH | `/appointments/:id/status` | Atualizar status e forma de pagamento | Sim |
| PATCH | `/appointments/:id/cancel` | Cancelar agendamento | Sim |
| GET | `/barbers` | Listar barbeiros | Sim |
| GET | `/barbers/profile` | Perfil do barbeiro logado | Sim |
| PUT | `/barbers/profile` | Atualizar perfil do barbeiro | Sim |
| GET | `/financial/dashboard` | Resumo financeiro, comissões e fluxo diário | Sim |

> Documentação Swagger disponível em `/api-docs` quando o servidor estiver rodando.
>
> Não existe um recurso `/clients` separado: os clientes são listados em `/users/clients` e criados via `/auth/register`.

---

## 🤝 Contribuição

Contribuições são bem-vindas. Leia o [CONTRIBUTING.md](./CONTRIBUTING.md) para conhecer o fluxo de branches, o padrão de commits e o processo de Pull Request.

---

## 👨‍💻 Autor

**Davi Ferreira**

Desenvolvedor responsável pela idealização e desenvolvimento do BarberPro.

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Davi_Ferreira-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/davirobertoferreira/)

[![Gmail](https://img.shields.io/badge/Gmail-Contato-D14836?style=for-the-badge&logo=gmail&logoColor=white)](mailto:davi2580vege@gmail.com)

---

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para detalhes.

---

<p align="center">
  Desenvolvido por <strong>Davi Ferreira</strong> 👋
  <br>
  <sub>BarberPro — Simplificando a gestão de barbearias.</sub>
</p>
