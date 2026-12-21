# 🗺️ Roadmap - BarberPro

## Legenda

- ✅ **Implementado** e disponível no repositório
- 🚧 **Parcial** (existe, mas com limitações)
- 📋 **Planejado** (documentado, ainda não implementado)

---

## 📊 Status atual

| Item | Status |
|---|---|
| Autenticação JWT (registro, login, `/auth/me`, recuperação de senha) | ✅ |
| CRUD de agendamentos, clientes, barbeiros e serviços | ✅ |
| Dashboard financeiro (faturamento, comissões, formas de pagamento) | ✅ |
| Deploy (Vercel + Render + Neon) | ✅ |
| PWA (manifest + service worker) | ✅ |
| RBAC no backend (middleware `authorizeRole`) | ✅ |
| Cadastro de clientes pelo painel (barbeiro/admin) | ✅ |
| Validação de entrada com Zod (rotas principais) | ✅ |
| Testes automatizados | ❌ |
| CI/CD com GitHub Actions | ❌ |

---

## 🧱 Fase 1: Fundação

**Objetivo:** estrutura base, autenticação e CRUD principal.

### ⚙️ Backend
- [x] Configurar projeto Node.js + Express
- [x] Configurar PostgreSQL e criar schema
- [x] Implementar autenticação JWT (register/login)
- [x] CRUD de usuários (clientes e barbeiros)
- [x] CRUD de serviços
- [x] Middleware de autenticação

### 💻 Frontend
- [x] Configurar React + Vite + Tailwind CSS
- [x] Sistema de rotas (React Router)
- [x] Páginas de login e registro
- [x] Layout base (header, sidebar, footer)
- [x] Dark mode funcional

### 🧪 Testes
- [ ] Testes automatizados (planejados; não existem no repositório)
- [x] Testes manuais de integração

**Entregável:** sistema de login funcional com CRUD básico. ✅

---

## 📅 Fase 2: Agendamentos e WhatsApp

**Objetivo:** core do negócio com fechamento via WhatsApp.

### ⚙️ Backend
- [x] CRUD de agendamentos
- [x] Validação de disponibilidade (evitar conflitos de horário)
- [x] Endpoint que retorna a URL `wa.me` com mensagem pré-formatada
- [x] Atualização de status (`pending_payment` → `confirmed` → `completed`)

### 💻 Frontend
- [x] Calendário visual / seletor de data e hora
- [x] Resumo do agendamento antes da confirmação
- [x] Redirecionamento para o WhatsApp
- [x] Dashboard de agendamentos

### 🧪 Testes
- [ ] Testes de validação de disponibilidade (planejados)
- [ ] Testes de conflitos de horário (planejados)

**Entregável:** sistema de agendamentos funcional. ✅

---

## 💰 Fase 3: Financeiro e Gestão de Clientes

**Objetivo:** controle de caixa e gestão de clientes.

### ⚙️ Backend
- [x] Relatórios de faturamento baseados em agendamentos `confirmed`/`completed`
- [x] Cálculo automático de comissões por barbeiro
- [x] Listagem e gestão de clientes

### 💻 Frontend
- [x] Dashboard financeiro com gráficos
- [ ] Tela dedicada de fechamento de caixa diário (o dashboard mostra o fluxo diário, mas não há fechamento de caixa)
- [x] Configurações de perfil do barbeiro (incluindo WhatsApp)

### 🧪 Testes
- [ ] Testes de cálculo de comissões (planejados)
- [ ] Testes de envio de e-mail (não aplicável: não há envio de e-mail implementado)

**Entregável:** dashboard financeiro funcional. ✅

---

## 🚀 Fase 4: Polimento e Deploy

**Objetivo:** produção, performance e experiência do usuário.

### ⚙️ Backend
- [x] Índices no banco
- [x] Rate limiting nas rotas de autenticação
- [x] Logging estruturado (Winston)
- [x] Tratamento robusto de erros (middleware central)
- [x] Documentação da API (Swagger)

### 💻 Frontend
- [x] Animações e transições
- [x] Loading states e skeleton screens
- [x] Validação de formulários (manual/HTML5, não Zod)
- [x] Responsividade mobile
- [x] PWA

### 🚀 Deploy
- [x] Render + Vercel + Neon
- [x] Variáveis de ambiente em produção
- [ ] Testes de carga
- [ ] Monitoramento (logs, uptime)

### 📄 Documentação
- [x] README completo
- [x] Guia de contribuição
- [x] Documentação de API (Swagger + `docs/api.md`)

**Entregável:** aplicação publicada e documentada. ✅

---

## 🔧 Lacunas técnicas conhecidas

- **Migrations:** schema aplicado manualmente; `financial_transactions` e `reset_token` divergem do código.
- **Testes e CI:** não há testes automatizados nem pipeline no GitHub Actions.
- **Sessão JWT:** token de 7 dias em `localStorage`, sem refresh token nem revogação.
- **Rate limiting:** aplicado apenas às rotas de `/auth`.
- **Recuperação de senha:** no modo MVP o código é retornado na resposta HTTP em vez de enviado por e-mail.
- **RBAC:** barbeiro e admin compartilham as mesmas permissões administrativas; não há permissões granulares.

---

## 🎨 Funcionalidades Futuras

- [ ] App mobile (React Native)
- [ ] Integração com WhatsApp via API oficial/Twilio
- [ ] Sistema de fidelidade (pontos, descontos)
- [ ] Galeria de fotos (antes/depois)
- [ ] Avaliações e reviews de clientes
- [ ] Múltiplas unidades (franquias)
- [ ] Recomendação de horários e previsão de faturamento (IA)
- [ ] Chatbot de agendamento

---

## ✅ Critérios de Pronto (Definition of Done)

Para uma funcionalidade ser considerada pronta:

- [ ] Testes automatizados passando
- [ ] Documentação atualizada
- [ ] Responsivo em mobile e desktop
- [ ] Sem erros no console (frontend e backend)
- [ ] Revisão de código
