# 🔐 JWT_SECRET

O backend usa `JWT_SECRET` para assinar e verificar os tokens JWT. **Nunca versione um segredo real** no repositório.

## Gerar JWT_SECRET

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

## Configurar

1. Gere um valor com o comando acima.
2. Adicione ao `server/.env`:

   ```env
   JWT_SECRET=valor_gerado_localmente
   ```

3. Configure a mesma variável no painel do Render (produção).
4. Se um segredo já foi exposto, gere um novo e atualize todos os ambientes.

> O `server/.env` é ignorado pelo Git. Use `server/.env.example` como referência.
