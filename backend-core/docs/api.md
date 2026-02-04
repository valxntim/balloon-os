# Documentação - Backend Core

## Visão Geral

O **backend-core** é um serviço FastAPI que funciona como o "cérebro" do Balloon OS.

```
[WhatsApp Engine] → [Backend Core] → [LLM (OpenAI)]
                         ↓
                  [Business Logic]
                         ↓
                  [Database/Cache]
```

## Estrutura

```
backend-core/
├── src/
│   ├── config.py              # Configurações
│   ├── main.py                # Ponto de entrada FastAPI
│   ├── domain/                # Lógica de negócio
│   │   ├── agents/            # Agents de IA
│   │   ├── models/            # Modelos de dados
│   │   └── services/          # Serviços
│   ├── infrastructure/        # Integrações externas
│   │   ├── db/                # Database
│   │   ├── llm/               # LLM Integration
│   │   └── whatsapp/          # WhatsApp Engine
│   └── interface/
│       └── api/
│           └── v1/            # API endpoints
├── requirements.txt           # Dependências
├── Dockerfile                 # Container image
└── pyproject.toml             # Projeto Python
```

## Como Rodar Localmente

```bash
# 1. Virtual environment
python -m venv venv
source venv/bin/activate

# 2. Instale dependências
pip install -r requirements.txt

# 3. Configure .env
cp .env.example .env
# Edite .env com suas credenciais

# 4. Inicie o servidor
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

Acesse: http://localhost:8000/docs (Swagger UI)

## APIs Principais

### 1. Webhook de Mensagens

**Endpoint:** `POST /webhook`

Recebe mensagens do Node.js engine.

```bash
curl -X POST http://localhost:8000/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "sender_id": "5561999999999",
    "sender_name": "João Silva",
    "chat_id": "5561999999999@c.us",
    "is_group": false,
    "message": "Olá, tudo bem?",
    "has_media": false
  }'
```

**Response:**
```json
{
  "status": "received",
  "message_id": "abc123"
}
```

### 2. Enviar Resposta

**Endpoint:** `POST /send`

⚠️ **Não chamado diretamente** - o backend chama Node.js

```python
# Dentro do backend:
import requests

response = requests.post('http://whatsapp-engine:3000/send', json={
    "number": "5561999999999",
    "message": "Resposta automática com IA"
})
```

### 3. Status de Saúde

**Endpoint:** `GET /health`

```bash
curl http://localhost:8000/health
```

**Response:**
```json
{
  "status": "healthy",
  "services": {
    "llm": "connected",
    "database": "connected"
  }
}
```

## LLM Integration

### Configurar OpenAI

```bash
# No .env:
LLM_PROVIDER=openai
LLM_API_KEY=sk-xxx...
LLM_MODEL=gpt-4
```

### Usar LLM no Código

```python
from src.infrastructure.llm import LLMClient

llm = LLMClient()

response = llm.generate(
    prompt="Responda de forma amigável",
    user_message="Olá!",
    context={
        "business_type": "loja",
        "tone": "professional"
    }
)

print(response)  # "Olá! Como posso ajudar você?"
```

### Customizar Prompts

```python
# src/domain/services/prompt_service.py

SYSTEM_PROMPT = """
Você é um assistente de atendimento ao cliente para uma loja online.
Seja amigável, profissional e conciso.
Se não souber a resposta, ofereça ajuda de um atendente humano.
"""

def create_customer_service_prompt(message: str, business_context: dict):
    return f"""
{SYSTEM_PROMPT}

Contexto do negócio:
- Tipo: {business_context.get('type', 'desconhecido')}
- Produtos: {business_context.get('products', [])}
- Horário: {business_context.get('hours', '24h')}

Mensagem do cliente: {message}

Responda em português brasileiro.
"""
```

## Banco de Dados

### Estrutura (Exemplo com SQLite)

```python
# src/infrastructure/db/models.py

from sqlalchemy import Column, String, DateTime, Boolean
from sqlalchemy.ext.declarative import declarative_base

Base = declarative_base()

class Conversation(Base):
    __tablename__ = "conversations"
    
    id = Column(String, primary_key=True)
    sender_id = Column(String, index=True)
    sender_name = Column(String)
    message = Column(String)
    response = Column(String)
    created_at = Column(DateTime)
    is_group = Column(Boolean)
```

### Query Exemplo

```python
from sqlalchemy.orm import Session
from src.infrastructure.db.models import Conversation

def get_user_history(session: Session, sender_id: str, limit: int = 10):
    """Retorna últimas mensagens do usuário"""
    return session.query(Conversation)\
        .filter(Conversation.sender_id == sender_id)\
        .order_by(Conversation.created_at.desc())\
        .limit(limit)\
        .all()
```

## Logging

```python
import logging

logger = logging.getLogger(__name__)

# Diferentes níveis
logger.debug("Variável x = 123")
logger.info("Processando mensagem de João")
logger.warning("Taxa de API alta")
logger.error("Erro ao conectar LLM")
logger.critical("Banco de dados indisponível")
```

**Veja os logs:**
```bash
docker-compose logs backend -f
```

## Testes

```bash
# Instalar pytest
pip install pytest pytest-cov

# Rodar testes
pytest

# Com cobertura
pytest --cov=src
```

**Exemplo de teste:**

```python
# tests/test_api.py

from fastapi.testclient import TestClient
from src.main import app

client = TestClient(app)

def test_webhook_received():
    response = client.post("/webhook", json={
        "sender_id": "123",
        "sender_name": "Test User",
        "chat_id": "123@c.us",
        "is_group": False,
        "message": "Hello",
        "has_media": False
    })
    
    assert response.status_code == 200
    assert response.json()["status"] == "received"
```

## Variáveis de Ambiente

```bash
# Obrigatórias
BACKEND_PORT=8000
LLM_API_KEY=sk-xxx...
LLM_PROVIDER=openai

# Opcionais
DEBUG=False
LOG_LEVEL=INFO
DATABASE_URL=sqlite:///db.sqlite3
REDIS_URL=redis://localhost:6379
```

## Troubleshooting

| Problema | Solução |
|----------|---------|
| "LLM API Key inválida" | Verifique `.env` e credenciais OpenAI |
| "Conexão recusada com Node" | Verifique se Node está rodando na porta 3000 |
| "Database locked" | Reinicie o container: `docker-compose restart backend` |
| "404 Not Found" | Verifique se endpoint existe em `src/interface/api/` |

## Próximos Passos

1. Implementar autenticação
2. Adicionar cache com Redis
3. Criar agents customizados
4. Adicionar analytics
5. Implementar fila de mensagens

---

Para dúvidas, abra uma [Issue](https://github.com/seu-usuario/balloon-os/issues)! 🚀
