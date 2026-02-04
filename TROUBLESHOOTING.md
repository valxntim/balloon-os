# ❓ FAQ & Troubleshooting

## Problemas Comuns

### 1. "QR Code não aparece nos logs"

**Sintomas:**
```
📡 Server Node ouvindo na porta 3000
```
Mas sem o QR Code depois.

**Soluções:**

```bash
# 1. Verifique se o container está realmente rodando
docker-compose ps

# 2. Verifique os logs completos
docker-compose logs whatsapp -f

# 3. Se não aparece, tente resetar
docker-compose down
rm -rf whatsapp-engine/.wwebjs_auth
docker-compose up -d
docker-compose logs whatsapp -f  # Aguarde ~30 segundos
```

---

### 2. "Failed to send message" (Erro 500)

**Problema:** Requisição POST chega, mas retorna erro.

```bash
# Veja o erro exato:
docker-compose logs whatsapp | tail -20
```

**Causas Comuns:**

| Erro | Solução |
|------|---------|
| `Chat not found` | Número incorreto. Use DDD: `5561999999999` |
| `clearStateTyping is not a function` | Função removida da lib (já corrigido) |
| `not connected` | Node desconectado. Escaneie QR novo |
| `rate limited` | Muitas mensagens rápido. Aguarde 3+ segundos |

---

### 3. "Cannot connect to whatsapp-engine:3000"

**Erro:** Backend não consegue chamar Node

```bash
# Verifique se Node está rodando
docker-compose ps

# Se não tiver status "Up", reinicie
docker-compose restart whatsapp

# Veja erros de inicialização
docker-compose logs whatsapp
```

**Se ainda não funcionar:**

```bash
# Teste conectividade entre containers
docker-compose exec backend sh
curl http://whatsapp:3000/send  # Deve retornar erro 405 (método não permitido)
```

---

### 4. "Port 3000 already in use"

```bash
# Encontre o processo na porta 3000
lsof -i :3000  # Mac/Linux
netstat -ano | findstr :3000  # Windows

# Mate o processo (ou mude a porta em docker-compose.yml)
kill -9 <PID>  # Mac/Linux
taskkill /PID <PID> /F  # Windows
```

---

### 5. "ModuleNotFoundError: No module named 'fastapi'"

```bash
# Instale dependências do backend
cd backend-core
pip install -r requirements.txt
```

---

### 6. "ECONNREFUSED 127.0.0.1:8000" (Backend offline)

```bash
# Verifique se backend está rodando
docker-compose ps

# Se não estiver, inicie
docker-compose up -d backend

# Veja erros
docker-compose logs backend -f
```

---

### 7. "WhatsApp bloqueou minha conta!"

⚠️ **Por quê?** WhatsApp detectou atividade de bot.

**Soluções:**

1. **Aumentar delays entre mensagens:**
```javascript
// whatsapp-engine/src/server.js
const delay = Math.floor(Math.random() * 5000) + 3000;  // 3-8 segundos
```

2. **Usar conta legítima:**
   - Não use contas novas
   - Use uma conta ativa há meses
   - Com histórico de conversas normais

3. **Implementar fila:**
```python
# Use Celery + Redis para envios em massa
from celery import Celery

app = Celery('balloon')

@app.task
def send_message_delayed(number, message):
    requests.post('http://whatsapp:3000/send', json={
        "number": number,
        "message": message
    })

# Chame com delay
send_message_delayed.apply_async(
    args=['556199999999', 'Olá!'],
    countdown=5  # Aguarde 5 segundos
)
```

4. **Se bloqueado:**
   - Tente desbloquear em: https://www.whatsapp.com/contact/phone-number-support/
   - Ou use nova conta

---

### 8. "LLM API key inválida"

```bash
# Verifique o .env
cat .env | grep LLM_API_KEY

# Se vazio, adicione:
echo "LLM_API_KEY=sk-xxx..." >> .env

# Reinicie backend
docker-compose restart backend
```

**Para OpenAI:**
1. Vá em https://platform.openai.com/api-keys
2. Crie nova chave
3. Copie e adicione ao `.env`

---

### 9. "Mensagens não chegam no backend"

**Verificação passo a passo:**

```bash
# 1. Node está recebendo mensagens?
docker-compose logs whatsapp | grep "\[Node\] Msg"

# Se não, WhatsApp Web não está conectado
# Verifique se QR foi escaneado

# 2. Node está enviando para backend?
docker-compose logs whatsapp | grep "Enviado para o Python"

# Se não, verifique a URL do backend em server.js
# Deve ser: http://backend:8000/webhook (dentro do Docker)

# 3. Backend está recebendo?
docker-compose logs backend | grep "webhook"
```

---

### 10. "Database locked" (SQLite)

```bash
# SQLite tem problemas com concorrência
# Solução 1: Reinicie
docker-compose restart backend

# Solução 2: Migre para PostgreSQL
# Veja docs do SQLAlchemy para mudança de BD
```

---

## Performance

### O sistema está lento?

**Checklist:**

```bash
# 1. Veja uso de recursos
docker stats

# 2. Se RAM alta, limite em docker-compose.yml:
services:
  backend:
    deploy:
      resources:
        limits:
          memory: 512M

# 3. Se CPU alta, otimize LLM:
# - Use gpt-3.5-turbo (mais rápido)
# - Reduza max_tokens
# - Use cache de respostas
```

---

## Logs Úteis

```bash
# Ver todos os logs em tempo real
docker-compose logs -f

# Apenas backend
docker-compose logs backend -f

# Apenas whatsapp-engine
docker-compose logs whatsapp -f

# Últimas 100 linhas
docker-compose logs --tail=100

# Com timestamps
docker-compose logs -t

# Filtrar por palavra
docker-compose logs | grep "error"
```

---

## Reset Completo

Se tudo virou um caos:

```bash
# 1. Pare tudo
docker-compose down

# 2. Remova dados
rm -rf .wwebjs_auth
rm -rf backend-core/*.db
rm -rf db.sqlite3

# 3. Comece do zero
docker-compose up -d

# 4. Aguarde ~30 segundos
sleep 30

# 5. Veja os logs
docker-compose logs -f
```

---

## Dúvidas Específicas?

- 📖 [README.md](README.md) - Visão geral
- 📚 [Backend Docs](backend-core/docs/api.md) - API Python
- 📚 [WhatsApp Docs](whatsapp-engine/docs/setup.md) - Node.js
- 🔒 [Segurança](SECURITY.md) - Guia de segurança
- 🤝 [Contribuir](CONTRIBUTING.md) - Como participar

---

## Ainda Não Resolveu?

Abra uma [Issue](https://github.com/seu-usuario/balloon-os/issues) com:

```markdown
## Descrição
O que aconteceu?

## Passos para Reproduzir
1. ...
2. ...
3. ...

## Saída Esperada vs Real
Esperado: ...
Real: ...

## Logs
[Cole os logs aqui]

## Ambiente
- OS: Windows/Mac/Linux
- Docker version: ...
- Python version: ...
- Node version: ...
```

---

**Última Atualização:** 04 de Fevereiro de 2026
