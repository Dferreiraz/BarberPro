# 📄 API Documentation - BarberPro

Documentação da API REST do BarberPro, gerada a partir das rotas reais em `server/src/routes/`.

## 🌐 Base URL

```text
Desenvolvimento: http://localhost:3333
Produção:        https://barberpro-agvh.onrender.com
```

> A API não usa prefixo `/api`. A documentação interativa (Swagger) fica em `/api-docs` quando o servidor está rodando.

## 🔑 Autenticação

As rotas protegidas exigem o token JWT no header:

```http
Authorization: Bearer <token>
```

O token é obtido em `POST /auth/login` (ou no registro) e expira em 7 dias.

## 📋 Visão geral dos endpoints

| Método | Rota | Descrição | Auth |
|---|---|---|---|
| POST | `/auth/register` | Registrar usuário | Não |
| POST | `/auth/login` | Autenticar e obter token | Não |
| GET | `/auth/me` | Validar token e retornar dados da sessão | Sim |
| POST | `/auth/forgot-password` | Solicitar código de recuperação | Não |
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
| GET | `/appointments` | Listar agendamentos (cliente: apenas os próprios) | Sim |
| POST | `/appointments` | Criar agendamento | Sim |
| PUT | `/appointments/:id` | Atualizar data, hora e observações (próprio ou barber/admin) | Sim |
| PATCH | `/appointments/:id/status` | Atualizar status e pagamento | Sim (barber/admin) |
| PATCH | `/appointments/:id/cancel` | Cancelar agendamento (próprio ou barber/admin) | Sim |
| GET | `/barbers` | Listar barbeiros disponíveis | Sim |
| GET | `/barbers/profile` | Perfil do barbeiro logado | Sim |
| PUT | `/barbers/profile` | Atualizar perfil do barbeiro | Sim |
| GET | `/financial/dashboard` | Resumo financeiro e comissões | Sim |

> Não existe recurso `/clients` separado. Clientes são listados em `/users/clients` e criados via `/auth/register`.

---

## 🔐 Autenticação

### POST /auth/register

Cria um usuário. Se `role` for `barber`, um perfil na tabela `barbers` também é criado.

**Body**

```json
{
  "name": "Davi Ferreira",
  "email": "davi@example.com",
  "password": "senha123",
  "role": "client",
  "phone": "5511999998888"
}
```

`role` aceita `client` (padrão), `barber` ou `admin` conforme a constraint do banco. A restrição de perfis no servidor (RBAC) está no roadmap.

**Response `201 Created`**

```json
{
  "message": "Usuário registrado com sucesso",
  "user": {
    "token": "jwt_token_here",
    "user": {
      "id": 1,
      "name": "Davi Ferreira",
      "email": "davi@example.com",
      "role": "client",
      "phone": "5511999998888",
      "created_at": "2026-12-21T12:00:00.000Z"
    }
  }
}
```

### POST /auth/login

**Body**

```json
{
  "email": "davi@example.com",
  "password": "senha123"
}
```

**Response `200 OK`**

```json
{
  "message": "Login feito com sucesso",
  "user": {
    "token": "jwt_token_here",
    "user": {
      "id": 1,
      "name": "Davi Ferreira",
      "email": "davi@example.com",
      "role": "client"
    }
  }
}
```

### GET /auth/me

Rota protegida de verificação de token.

**Response `200 OK`**

```json
{
  "message": "Rota protegida acessada com sucesso!",
  "userId": 1
}
```

### POST /auth/forgot-password

**Body**

```json
{ "email": "davi@example.com" }
```

**Response `200 OK`**

```json
{
  "message": "Código de recuperação gerado. (Modo MVP: use este código)",
  "resetToken": "123456"
}
```

> ⚠️ No modo MVP atual o código é retornado na resposta HTTP. Em produção, o ideal é enviá-lo por e-mail e nunca expô-lo no corpo da resposta.

### POST /auth/reset-password

**Body**

```json
{
  "token": "123456",
  "newPassword": "novaSenha123"
}
```

**Response `200 OK`**

```json
{ "message": "Senha alterada com sucesso!" }
```

---

## 👥 Usuários

Todas exigem `Authorization: Bearer <token>`.

### GET /users

```json
[
  {
    "id": 1,
    "name": "Davi Ferreira",
    "email": "davi@example.com",
    "phone": "5511999998888",
    "role": "client",
    "created_at": "2026-12-21T12:00:00.000Z"
  }
]
```

### GET /users/barbers

Mesmo formato, filtrando usuários com `role = "barber"`.

### GET /users/clients

Mesmo formato, filtrando usuários com `role = "client"`.

### DELETE /users/:id

**Response `200 OK`**

```json
{ "message": "Usuário excluído com sucesso" }
```

Não é possível excluir a própria conta por esta rota nem um cliente com histórico de agendamentos. Requer role `barber` ou `admin`.

As listagens `GET /users` e `GET /users/clients` também exigem `barber`/`admin`. `GET /users/barbers` continua acessível a qualquer usuário autenticado, pois o cliente precisa da lista para agendar.

---

## 🧑‍🤝‍🧑 Clientes

### POST /clients

Cadastra um novo cliente pelo painel. Requer `Authorization` e role `barber` ou `admin`.

**Body**

```json
{
  "name": "Maria Souza",
  "email": "maria@example.com",
  "phone": "5511999998888",
  "password": "senha123"
}
```

`role` não é aceito: o cadastro sempre cria `role = "client"`.

**Response `201 Created`**

```json
{
  "message": "Cliente cadastrado com sucesso",
  "data": {
    "id": 20,
    "name": "Maria Souza",
    "email": "maria@example.com",
    "phone": "5511999998888",
    "role": "client",
    "created_at": "2026-12-21T12:00:00.000Z"
  }
}
```

**Erros**

- `400` — dados inválidos (nome curto, e-mail inválido, senha com menos de 6 caracteres).
- `401` — token ausente ou inválido.
- `403` — usuário autenticado sem role `barber`/`admin`.
- `409` — e-mail já cadastrado:

```json
{ "message": "Já existe um usuário com este e-mail" }
```

---

## 💈 Serviços

### GET /services (pública)

```json
[
  {
    "id": 1,
    "name": "Corte Degradê",
    "description": "Corte moderno com degradê",
    "price": "45.00",
    "duration_minutes": 30,
    "is_active": true,
    "created_at": "2026-12-21T12:00:00.000Z"
  }
]
```

### POST /services

**Body**

```json
{
  "name": "Corte Degradê",
  "description": "Corte moderno com degradê",
  "price": 45.0,
  "duration_minutes": 30
}
```

**Response `201 Created`** — objeto do serviço criado.

### PUT /services/:id

Aceita os mesmos campos do create (parciais). Retorna o serviço atualizado.

### DELETE /services/:id

**Response `200 OK`**

```json
{ "message": "Serviço removido com sucesso" }
```

---

## 📅 Agendamentos

Todas exigem autenticação.

### GET /appointments

```json
[
  {
    "id": 15,
    "date": "2026-12-22T03:00:00.000Z",
    "time": "14:30:00",
    "status": "pending_payment",
    "total_price": "45.00",
    "payment_method": null,
    "client_name": "Davi Ferreira",
    "barber_name": "Carlos Silva",
    "service_name": "Corte Degradê"
  }
]
```

### POST /appointments

O `clientId` vem do token, não do body.

**Body**

```json
{
  "barberId": 2,
  "serviceId": 3,
  "date": "2026-12-22",
  "time": "14:30",
  "totalPrice": 45.0,
  "notes": "Preferência por degradê baixo"
}
```

**Response `201 Created`**

```json
{
  "message": "Agendamento criado com sucesso",
  "data": {
    "appointment": {
      "id": 15,
      "client_id": 1,
      "barber_id": 2,
      "service_id": 3,
      "date": "2026-12-22T03:00:00.000Z",
      "time": "14:30:00",
      "status": "pending_payment",
      "total_price": "45.00",
      "notes": "Preferência por degradê baixo"
    },
    "whatsappUrl": "https://wa.me/5511999998888?text=Ol%C3%A1..."
  }
}
```

O `whatsappUrl` é `null` se o barbeiro não tiver telefone cadastrado.

### PUT /appointments/:id

**Body**

```json
{
  "date": "2026-12-23",
  "time": "15:00",
  "notes": "Nova observação"
}
```

**Response `200 OK`** — `{ "message": "Agendamento atualizado com sucesso", "data": { ... } }`

### PATCH /appointments/:id/status

**Body**

```json
{
  "status": "confirmed",
  "paymentMethod": "pix"
}
```

`status`: `pending_payment` | `confirmed` | `completed` | `cancelled`.
`paymentMethod`: `cash` | `credit` | `debit` | `pix` (gravado quando o status é `confirmed` ou `completed`).

**Response `200 OK`** — `{ "message": "Status do agendamento atualizado", "data": { ... } }`

### PATCH /appointments/:id/cancel

Sem body. Não cancela agendamentos já `completed` ou `cancelled`.

**Response `200 OK`** — `{ "message": "Agendamento cancelado com sucesso", "data": { ... } }`

---

## 👨‍💈 Barbeiros

Todas exigem autenticação.

### GET /barbers

Lista apenas barbeiros disponíveis (`is_available = true`).

```json
[
  {
    "id": 2,
    "bio": "Especialista em degradê",
    "commission_rate": "50.00",
    "is_available": true,
    "name": "Carlos Silva",
    "email": "carlos@example.com",
    "phone": "5511999998888"
  }
]
```

### GET /barbers/profile

Retorna o perfil de barbeiro do usuário logado (`barber_id`, `bio`, `commission_rate`, `is_available`, `user_id`, `name`, `email`, `phone`). Retorna erro se o usuário não tiver perfil de barbeiro.

### PUT /barbers/profile

**Body**

```json
{
  "bio": "Especialista em degradê e barba",
  "commission_rate": 50,
  "phone": "5511999998888"
}
```

**Response `200 OK`**

```json
{
  "message": "Perfil atualizado com sucesso",
  "data": { "id": 1, "name": "Carlos Silva", "phone": "5511999998888" }
}
```

---

## 💰 Financeiro

### GET /financial/dashboard

Calculado diretamente da tabela `appointments` (não existe tabela `financial_transactions` no schema atual).

**Response `200 OK`**

```json
{
  "summary": {
    "totalRevenueMonth": 5420.0,
    "totalCommissionMonth": 2710.0,
    "totalAppointmentsMonth": 120
  },
  "dailyTrend": [
    { "day": "2026-12-01T00:00:00.000Z", "total_revenue": "450.00", "total_commission": "225.00", "total_appointments": "10" }
  ],
  "paymentMethods": [
    { "payment_method": "pix", "total_amount": "3200.00", "count": "70" }
  ],
  "barberCommissions": [
    { "barber_name": "Carlos Silva", "commission_rate": "50.00", "total_appointments": "45", "total_revenue_generated": "4200.00", "total_commission_earned": "2100.00" }
  ]
}
```

---

## ⚠️ Formato de erro

```json
{
  "message": "E-mail ou senha inválidos",
  "error": "E-mail ou senha inválidos"
}
```

- `400` — erro de regra de negócio ou constraint do banco (ex.: e-mail duplicado, horário ocupado).
- `401` — token ausente/inválido.
- `500` — erro interno (em produção a mensagem real é ocultada).

O campo `error` só aparece em desenvolvimento (`NODE_ENV=development`).
