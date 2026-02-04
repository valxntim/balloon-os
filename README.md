# 🚀 Balloon OS - WhatsApp AI Bot para Microempreendedores

> Um bot WhatsApp inteligente alimentado por IA para transformar o atendimento ao cliente e insights de negócio para microempreendedores.

![Status](https://img.shields.io/badge/status-em%20desenvolvimento-yellow)
![License](https://img.shields.io/badge/license-MIT-green)
![Python](https://img.shields.io/badge/python-3.9+-blue)
![Node.js](https://img.shields.io/badge/node.js-18+-green)

## 📋 Visão Geral

**Balloon OS** é uma plataforma open-source que integra WhatsApp com inteligência artificial para ajudar microempreendedores a:

✨ **Atendimento ao Cliente**
- Respostas automáticas inteligentes 24/7
- Classifica e roteia mensagens
- Histórico de conversas centralizado

📊 **Insights de Negócio**
- Análise automática de feedback de clientes
- Detecção de padrões e tendências
- Sugestões de melhoria baseadas em IA

🤖 **Automação Inteligente**
- Processamento de pedidos
- Agendamentos automáticos
- Notificações personalizadas

## 🏗️ Arquitetura

```
┌─────────────────────────────────────────────────────────────┐
│                       WhatsApp Web                          │
└────────────────────────┬────────────────────────────────────┘
                         │
                    (Mensagens)
                         │
         ┌───────────────▼───────────────┐
         │   Node.js Engine (3000)       │
         │  • WhatsApp Web.js            │
         │  • Webhook dispatcher         │
         │  • Humanização de envios      │
         └───────────────┬───────────────┘
                         │
            (HTTP/REST - Port 3000)
                         │
         ┌───────────────▼───────────────┐
         │   Python Backend (8000)       │
         │  • FastAPI                    │
         │  • LLM Integration            │
         │  • Business Logic             │
         │  • Data Processing            │
         └─────────────────────────────────┘
                         │
         ┌───────────────▼───────────────┐
         │    LLM Provider               │
         │  • OpenAI GPT-4               │
         │  • Custom Prompts             │
         │  • Fine-tuning Ready          │
         └───────────────────────────────┘
```

## ⚡ Quick Start

### Pré-requisitos
- Docker & Docker Compose
- Python 3.9+
- Node.js 18+

### Instalação

```bash
# 1. Clone o repositório
git clone https://github.com/seu-usuario/balloon-os.git
cd balloon-os

# 2. Configure as variáveis de ambiente
cp .env.example .env
# Edite .env com suas credenciais

# 3. Inicie os serviços
docker-compose up -d

# 4. Escaneie o QR Code
docker-compose logs whatsapp | grep -A 10 "QR"
```

## 📖 Documentação

### Componentes

**whatsapp-engine** (Node.js - Port 3000)
- Integração com WhatsApp Web via selenium
- Webhook dispatcher para backend
- Humanização de envios (delay, typing state)
- [Documentação Completa](./whatsapp-engine/docs/setup.md)

**backend-core** (Python FastAPI - Port 8000)
- Processamento de mensagens
- Integração com LLM
- Business logic e automações
- [Documentação Completa](./backend-core/docs/api.md)

## 🔐 Segurança & Open Source

### ✅ Implementado
- Credenciais em `.env` (não versionado)
- `.gitignore` configurado para secrets
- Validação de entrada em todas as rotas
- Logs sanitizados (sem dados sensíveis)

### 📋 Antes de fazer deploy:
1. Criar `.env` com suas credenciais
2. Nunca fazer commit de `.env`, credenciais ou chaves
3. Usar HTTPS em produção
4. Implementar rate limiting
5. Usar secrets manager (AWS, Azure, Vault)

## 🚀 Enviando Mensagens (Testes)

### Via PowerShell (Windows)
```powershell
$body = @{
    number = "5561999999999"
    message = "Olá! Testando o Balloon OS 🚀"
} | ConvertTo-Json

Invoke-WebRequest -Uri "http://localhost:3000/send" `
  -Method Post `
  -ContentType "application/json" `
  -Body $body
```

### Via Python (Backend)
```python
import requests

response = requests.post('http://whatsapp-engine:3000/send', json={
    "number": "5561999999999",
    "message": "Olá! Testando via Python"
})

print(response.json())  # {"status": "sent"}
```

## 🎯 Roadmap

### Fase 1 (Atual) - MVP
- ✅ Integração WhatsApp Web
- ✅ Webhook de mensagens
- ✅ Rota de envio
- 🔄 LLM Integration
- 🔄 Prompt Engineering

### Fase 2 - Automação
- [ ] Processamento de pedidos
- [ ] Agendamento automático
- [ ] Catálogos de produtos

### Fase 3 - Insights
- [ ] Dashboard de análise
- [ ] Relatórios automáticos
- [ ] IA para recomendações

### Fase 4 - Escalabilidade
- [ ] Multi-tenant
- [ ] Marketplace
- [ ] Integrações

## 🤝 Como Contribuir

1. Fork o repositório
2. Crie sua branch: `git checkout -b feature/sua-feature`
3. Commit: `git commit -m 'feat: descrição'`
4. Push: `git push origin feature/sua-feature`
5. Abra um Pull Request

**Padrões:**
- Python: PEP 8
- JavaScript: Standard JS
- Commits: Conventional Commits

## 📦 Stack Tecnológico

| Componente | Tecnologia |
|-----------|-----------|
| WhatsApp | whatsapp-web.js |
| Backend | FastAPI (Python) |
| LLM | OpenAI API |
| Cache | Redis (opcional) |
| Database | SQLite/PostgreSQL |
| DevOps | Docker Compose |

## 💬 Suporte

- 📖 [Documentação](./docs)
- 🐛 [Issues](https://github.com/seu-usuario/balloon-os/issues)
- 💬 [Discussions](https://github.com/seu-usuario/balloon-os/discussions)

## 📄 Licença

MIT License - veja [LICENSE](LICENSE)

---

**Feito com ❤️ para microempreendedores**

*Balloon OS - Elevando seus negócios* 🎈

See `.env` file for configuration.
