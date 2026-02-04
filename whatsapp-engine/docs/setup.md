# Documentação - WhatsApp Engine

## Visão Geral

O **whatsapp-engine** é um serviço Node.js que:
1. Conecta ao WhatsApp Web via Selenium
2. Recebe mensagens em tempo real
3. Envia para o Backend (Python) processar
4. Responde mensagens comandadas pelo Backend

## Arquitetura

```
WhatsApp Web
    ↓ (Selenium)
Node.js Engine
    ├─→ [Recebe] → POST /webhook → Python Backend
    └─← [Envia] ← POST /send ← Python Backend
```

## Setup Inicial

### 1. Instale Dependências

```bash
cd whatsapp-engine
npm install
```

### 2. Variáveis de Ambiente

```bash
# .env
PORT=3000
BACKEND_URL=http://backend:8000
NODE_ENV=development
```

### 3. Inicie o Serviço

```bash
# Desenvolvimento
npm run dev

# Produção
npm start
```

## Rotas HTTP

### 1. POST /send - Enviar Mensagem

**O Backend chama isso para enviar mensagens**

```bash
curl -X POST http://localhost:3000/send \
  -H "Content-Type: application/json" \
  -d '{
    "number": "5561999999999",
    "message": "Olá! Como posso ajudar?"
  }'
```

**Request:**
```json
{
  "number": "5561999999999",  // Sem @ - será adicionado
  "message": "Texto da mensagem"
}
```

**Response (sucesso):**
```json
{
  "status": "sent"
}
```

**Response (erro):**
```json
{
  "error": "Failed to send message",
  "details": "Chat not found"
}
```

### 2. GET /health - Status

```bash
curl http://localhost:3000/health
```

**Response:**
```json
{
  "status": "ok",
  "whatsapp": "connected",
  "uptime": 3600
}
```

## Eventos

### Quando uma Mensagem Chega

1. WhatsApp dispara evento `message`
2. Node.js processa e formata
3. Envia para Backend via `POST /webhook`

```javascript
client.on('message', async msg => {
  const payload = {
    sender_id: contact.id.user,
    sender_name: contact.pushname,
    chat_id: chat.id._serialized,
    is_group: chat.isGroup,
    message: msg.body,
    has_media: msg.hasMedia
  };
  
  await axios.post('http://backend:8000/webhook', payload);
});
```

### Estados Monitorados

```javascript
client.on('qr', (qr) => {
  // QR Code gerado - escanear no celular
  console.log('Escaneie:', qr);
});

client.on('ready', () => {
  // Conectado com sucesso
  console.log('✅ WhatsApp Pronto!');
});

client.on('auth_failure', () => {
  // Falha de autenticação
  console.error('❌ Autenticação falhou');
});

client.on('disconnected', () => {
  // Desconectado
  console.log('⚠️ Desconectado do WhatsApp');
});
```

## Humanização de Envios

**Por que é importante?**
WhatsApp detecta bots e banidos contas que fazem:
- Envios muito rápidos
- Sem variação de timing
- Sem simulação de "digitação"

**Como implementamos:**

```javascript
app.post('/send', async (req, res) => {
  const { number, message } = req.body;
  const chatId = number.includes('@') ? number : `${number}@c.us`;

  try {
    // 1. Simula digitação
    const chat = await client.getChatById(chatId);
    await chat.sendStateTyping();

    // 2. Aguarda 1-3 segundos (aleatório)
    const delay = Math.floor(Math.random() * 2000) + 1000;
    await new Promise(resolve => setTimeout(resolve, delay));

    // 3. Envia mensagem
    await client.sendMessage(chatId, message);

    res.json({ status: 'sent' });
  } catch (error) {
    res.status(500).json({ error: 'Failed' });
  }
});
```

## Gerenciamento de Sessão

### Primeira Conexão

```
1. Node inicia
2. Tenta carregar sessão salva em .wwebjs_auth/
3. Se não encontrar, exibe QR Code
4. Você escaneia com seu celular
5. Sessão é salva para próximas inicializações
```

### Reutilizar Sessão

```bash
# A sessão fica salva em:
# .wwebjs_auth/session-<numero>/

# Para resetar (escanear QR novo):
rm -rf .wwebjs_auth/
docker-compose restart whatsapp
```

## Logs

### Ver Logs em Tempo Real

```bash
docker-compose logs whatsapp -f
```

### Exemplo de Log Normal

```
📡 Server Node ouvindo na porta 3000
✅ WhatsApp Conectado e Pronto!
🚀 Engine rodando. Aguardando mensagens...
[Node] Msg de João Silva: Olá!
   ↳ Enviado para o Python com sucesso! 🐍
[Node] Tentando enviar para 5561999999999@c.us: "Oi João!"
   ✅ Enviado com sucesso!
```

## Tratamento de Erros

| Erro | Causa | Solução |
|------|-------|---------|
| "chat.sendStateTyping is not a function" | Função não existe | Remova ou use alternativa |
| "Failed to send message" | Chat não encontrado | Verifique o número (com DDD) |
| "Cannot GET /webhook" | Rota não existe | Verifique endpoint Python |
| "ECONNREFUSED backend:8000" | Backend offline | Inicie: `docker-compose up` |

## Desenvolvimento

### Arquitetura do Código

```javascript
// server.js é dividido em seções:

// 1. IMPORTS
const { Client, LocalAuth } = require('whatsapp-web.js');

// 2. SETUP (client config, server config)
const client = new Client({ ... });
const app = express();

// 3. EVENTOS (client.on)
client.on('qr', ...);
client.on('message', ...);

// 4. ROTAS (app.post, app.get)
app.post('/send', ...);
app.get('/health', ...);

// 5. INICIALIZAÇÃO
client.initialize();
app.listen(PORT);
```

### Melhorias Futuras

- [ ] Suporte a grupos
- [ ] Processamento de mídia (imagens, vídeos)
- [ ] Reações com emoji
- [ ] Message edits/deletes
- [ ] Autenticação das rotas
- [ ] Rate limiting
- [ ] Fila de mensagens

## Troubleshooting

### QR Code não aparece

```bash
# Verifique os logs
docker-compose logs whatsapp | grep -i qr

# Reinicie
docker-compose restart whatsapp
docker-compose logs whatsapp -f  # Aguarde ~30s
```

### Mensagens não saem

```bash
# 1. Verifique o número (com DDD completo)
# 2. Escaneie QR novo se conta foi banida
# 3. Aguarde ~3s entre mensagens (implementado)
# 4. Veja logs: docker-compose logs whatsapp
```

### Desconectar/Reconectar

```bash
# O Node tenta reconectar automaticamente
# Se não funcionar:
docker-compose restart whatsapp
```

## Performance & Limites

⚠️ **Respeite os limites do WhatsApp:**

```
Rate Limits:
- Max 50 mensagens/minuto
- Max 100 contatos diferentes/dia
- Evite palavras-chave suspeitas
- Não repita mesma mensagem >5x

Recomendações:
- Use fila (Redis/BullMQ) para envios em massa
- Implemente backoff exponencial em erros
- Monitore taxa de erro
- Log de todas as tentativas
```

## Próximos Passos

1. Adicionar suporte a grupos
2. Processar mídia
3. Implementar fila com Redis
4. Adicionar autenticação
5. Setup para múltiplas contas

---

Para dúvidas: [Issues](https://github.com/seu-usuario/balloon-os/issues) 🚀
