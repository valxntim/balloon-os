# 🤖 Guia de LLM Integration

## Visão Geral

Seu bot será "inteligente" porque integra com um **Large Language Model (LLM)** como OpenAI, Anthropic ou outro.

```
[Mensagem do Cliente]
        ↓
[Backend Python]
        ↓
[Formata Prompt com Contexto]
        ↓
[Chama OpenAI API]
        ↓
[Recebe Resposta Inteligente]
        ↓
[Envia via WhatsApp]
```

---

## 1️⃣ Configurar OpenAI

### Passo 1: Criar Conta

1. Vá em https://platform.openai.com
2. Sign up ou login
3. Vá em [API Keys](https://platform.openai.com/account/api-keys)
4. Clique "Create new secret key"
5. Copie a chave (mostrada uma única vez)

### Passo 2: Adicionar ao .env

```bash
cat >> .env << EOF
LLM_PROVIDER=openai
LLM_API_KEY=sk-XXXXX_SUA_CHAVE_AQUI_XXXXX
LLM_MODEL=gpt-3.5-turbo  # ou gpt-4
EOF
```

### Passo 3: Testar Configuração

```bash
# Dentro do container backend
docker-compose exec backend python

# Digite:
import os
print(os.getenv("LLM_API_KEY"))  # Deve mostrar a chave
```

---

## 2️⃣ Implementar LLM no Backend

### Criar um Serviço LLM

```python
# backend-core/src/infrastructure/llm/openai_client.py

import os
from openai import OpenAI

class LLMClient:
    def __init__(self):
        api_key = os.getenv("LLM_API_KEY")
        if not api_key:
            raise ValueError("LLM_API_KEY não configurada")
        
        self.client = OpenAI(api_key=api_key)
        self.model = os.getenv("LLM_MODEL", "gpt-3.5-turbo")
    
    def generate_response(self, user_message: str, context: dict = None) -> str:
        """Gera resposta inteligente usando LLM"""
        
        system_prompt = self._build_system_prompt(context)
        
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_message}
            ],
            temperature=0.7,
            max_tokens=500,
        )
        
        return response.choices[0].message.content
    
    def _build_system_prompt(self, context: dict) -> str:
        """Monta o prompt do sistema com contexto do negócio"""
        
        if not context:
            context = {}
        
        business_type = context.get("business_type", "geral")
        business_name = context.get("business_name", "Nossa Loja")
        
        return f"""
Você é um atendente de cliente amigável e profissional da {business_name}.

Tipo de negócio: {business_type}

INSTRUÇÕES:
1. Seja sempre polido e amigável
2. Responda em português brasileiro
3. Respostas curtas (máximo 2-3 linhas)
4. Se não souber a resposta, ofereça falar com um atendente humano
5. Use emojis quando apropriado
6. Nunca prometa algo que não pode cumprir

Pronto para ajudar!
"""
```

### Usar o Serviço no Webhook

```python
# backend-core/src/interface/api/v1/webhooks.py

from fastapi import APIRouter, HTTPException
from src.infrastructure.llm.openai_client import LLMClient
import requests

router = APIRouter(prefix="/api/v1", tags=["webhooks"])

llm_client = LLMClient()

@router.post("/webhook")
async def receive_message(payload: dict):
    """Recebe mensagem do WhatsApp, processa com IA, responde"""
    
    try:
        sender_id = payload.get("sender_id")
        sender_name = payload.get("sender_name")
        message = payload.get("message")
        
        print(f"📩 Mensagem de {sender_name}: {message}")
        
        # 1. Gera resposta com IA
        context = {
            "business_type": "loja online",
            "business_name": "Minha Loja",
            "customer_name": sender_name
        }
        
        response = llm_client.generate_response(message, context)
        
        print(f"🤖 IA respondeu: {response}")
        
        # 2. Envia resposta via WhatsApp
        send_response = requests.post(
            'http://whatsapp:3000/send',
            json={
                "number": sender_id,
                "message": response
            }
        )
        
        if send_response.status_code == 200:
            print(f"✅ Resposta enviada para {sender_name}")
        else:
            print(f"❌ Erro ao enviar: {send_response.text}")
        
        return {"status": "processed"}
        
    except Exception as e:
        print(f"❌ Erro: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
```

---

## 3️⃣ Customizar Prompts por Tipo de Negócio

```python
# backend-core/src/domain/services/prompt_service.py

PROMPTS = {
    "loja_online": """
Você é um atendente de e-commerce amigável.

INFORMAÇÕES:
- Vendemos produtos de qualidade
- Entrega em 24-48h
- Garantia de 30 dias
- WhatsApp, Email e Chat 24/7

COMUM:
- Não prometa prazo menor que 24h
- Se não souber preço, diga "consultarei"
- Sempre ofereça cupom de desconto
""",
    
    "consultoria": """
Você é um consultor profissional.

ESTILO:
- Formal mas acessível
- Emojis mínimos
- Respostas mais longas OK
- Faça perguntas esclarecedoras
""",
    
    "restaurante": """
Você é atendente de restaurante.

ESPECIAL:
- Cardápio disponível em: [link]
- Horário: 11h-23h
- Delivery: WhatsApp ou app
- Promoções: Terça-feira 20% OFF
""",
}

def get_prompt(business_type: str) -> str:
    return PROMPTS.get(business_type, PROMPTS["loja_online"])
```

---

## 4️⃣ Cache de Respostas (Economia $)

OpenAI cobra por token. Cache economiza dinheiro:

```python
import redis
import json
from datetime import timedelta

class LLMClientWithCache(LLMClient):
    def __init__(self):
        super().__init__()
        self.cache = redis.Redis(host='redis', port=6379, decode_responses=True)
    
    def generate_response(self, user_message: str, context: dict = None) -> str:
        # Cria chave do cache
        cache_key = f"llm:{hash(user_message)}"
        
        # Verifica cache
        cached = self.cache.get(cache_key)
        if cached:
            print("💾 Resposta do cache!")
            return cached
        
        # Chama LLM
        response = super().generate_response(user_message, context)
        
        # Armazena no cache por 24h
        self.cache.setex(cache_key, timedelta(hours=24), response)
        
        return response
```

---

## 5️⃣ Diferentes Provedores LLM

### OpenAI (Recomendado)

```python
from openai import OpenAI

client = OpenAI(api_key="sk-...")
response = client.chat.completions.create(
    model="gpt-4",
    messages=[{"role": "user", "content": "Olá"}]
)
```

### Anthropic Claude

```bash
pip install anthropic
```

```python
from anthropic import Anthropic

client = Anthropic(api_key="sk-ant-...")
response = client.messages.create(
    model="claude-3-haiku-20240307",
    max_tokens=1024,
    messages=[{"role": "user", "content": "Olá"}]
)
```

### Groq (Rápido & Barato)

```bash
pip install groq
```

```python
from groq import Groq

client = Groq(api_key="gsk-...")
response = client.chat.completions.create(
    model="mixtral-8x7b-32768",
    messages=[{"role": "user", "content": "Olá"}]
)
```

### Local (Ollama - Gratuito)

```bash
# Instale Ollama em https://ollama.ai
ollama pull llama2
ollama serve

# No código:
import requests

response = requests.post("http://localhost:11434/api/generate", json={
    "model": "llama2",
    "prompt": "Olá",
    "stream": False
})
```

---

## 6️⃣ Fine-tuning (Treinar com Seus Dados)

```python
# Se tiver histórico de conversas, treine o modelo

import openai

# Prepare dados no formato correto
training_data = [
    {
        "messages": [
            {"role": "system", "content": "Você é atendente..."},
            {"role": "user", "content": "Como faço para comprar?"},
            {"role": "assistant", "content": "Acesse nosso site..."}
        ]
    }
]

# Crie arquivo jsonl
with open("training.jsonl", "w") as f:
    for item in training_data:
        f.write(json.dumps(item) + "\n")

# Upload
file_response = openai.File.create(
    file=open("training.jsonl"),
    purpose="fine-tune"
)

# Fine-tune
ft_response = openai.FineTune.create(
    training_file=file_response.id,
    model="gpt-3.5-turbo"
)

# Use modelo customizado
response = openai.ChatCompletion.create(
    model=ft_response.fine_tuned_model,
    messages=[...]
)
```

---

## 7️⃣ Custos & Otimizações

### Preços OpenAI (2026)

| Modelo | Input | Output |
|--------|-------|--------|
| GPT-3.5 Turbo | $0.50/1M tokens | $1.50/1M tokens |
| GPT-4 | $3/1M tokens | $6/1M tokens |

### Economizar Dinheiro

```python
# ✅ Use gpt-3.5-turbo (10x mais barato que GPT-4)
# ✅ Implemente cache (reutilize respostas)
# ✅ Use temperature=0.7 (mais determinístico = menos tokens)
# ✅ Limite max_tokens (500-1000 é suficiente)
# ✅ Agrupe múltiplas requisições

def generate_batch_responses(messages: list):
    """Processa múltiplas mensagens em uma chamada"""
    
    batch_prompt = "Responda cada mensagem:\n"
    for i, msg in enumerate(messages, 1):
        batch_prompt += f"{i}. {msg}\n"
    
    response = self.client.chat.completions.create(
        model=self.model,
        messages=[{"role": "user", "content": batch_prompt}],
        temperature=0
    )
    
    return response.choices[0].message.content
```

---

## 8️⃣ Testes de LLM

```python
# tests/test_llm.py

from src.infrastructure.llm.openai_client import LLMClient

def test_generate_response():
    llm = LLMClient()
    
    response = llm.generate_response(
        "Olá, como posso fazer um pedido?",
        context={"business_type": "loja_online"}
    )
    
    # Verificações
    assert response is not None
    assert len(response) > 0
    assert len(response) < 500  # Não muito longo
    assert "português" in response.lower() or any(
        char in response for char in "áéíóúãõç"
    )  # Está em português

def test_cache():
    llm = LLMClientWithCache()
    
    msg = "Qual é o preço?"
    
    # Primeira chamada (hit da API)
    resp1 = llm.generate_response(msg)
    
    # Segunda chamada (deve vir do cache)
    resp2 = llm.generate_response(msg)
    
    assert resp1 == resp2  # Mesma resposta
```

---

## 9️⃣ Monitoramento

```python
import logging
from datetime import datetime

logger = logging.getLogger(__name__)

def generate_response_with_logging(self, user_message: str, context: dict = None):
    start_time = datetime.now()
    
    try:
        response = super().generate_response(user_message, context)
        
        duration = (datetime.now() - start_time).total_seconds()
        
        logger.info(f"""
        LLM Call:
        - Duration: {duration:.2f}s
        - Tokens: ~{len(response.split())} (aprox)
        - Model: {self.model}
        - Status: SUCCESS
        """)
        
        return response
        
    except Exception as e:
        logger.error(f"LLM Error: {str(e)}", exc_info=True)
        raise
```

---

## 🔟 Próximos Passos

1. ✅ Configurar OpenAI
2. ✅ Implementar LLMClient
3. ✅ Integrar com webhook
4. ✅ Testar com mensagens reais
5. ✅ Otimizar prompts para seu negócio
6. ✅ Implementar cache
7. ✅ Fine-tuning com dados reais
8. ✅ Monitorar custos

---

## 📚 Recursos

- [OpenAI Docs](https://platform.openai.com/docs/)
- [Anthropic Docs](https://docs.anthropic.com/)
- [Groq Docs](https://console.groq.com/docs)
- [Prompt Engineering Guide](https://platform.openai.com/docs/guides/prompt-engineering)

---

**Agora seu bot é inteligente! 🤖✨**
