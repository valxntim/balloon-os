# 🔒 SEGURANÇA - Guia de Boas Práticas

## ⚠️ IMPORTANTE ANTES DE FAZER UPLOAD PÚBLICO

### 1. Remova Arquivos Sensíveis

```bash
# Verifique antes de fazer git push
ls -la | grep -E "\.env|\.key|\.pem|\.secret|session"

# Remova se existirem:
rm .env
rm .wwebjs_auth/
rm *.pem
rm *.key
```

### 2. Verifique o .gitignore

```bash
# Confirme que está configurado:
cat .gitignore | grep -E "env|key|secret|auth"
```

**Seu .gitignore DEVE ter:**
```
.env
.env.*
!.env.example
.wwebjs_auth/
*.pem
*.key
*.secret
credentials.json
session.json
```

### 3. Inspecione o Git History

```bash
# Procure por secrets que possam ter sido commitados:
git log -p | grep -i "key\|secret\|password"

# Se encontrou, use git-filter-branch ou BFG:
brew install bfg  # ou download em https://rtyley.github.io/bfg-repo-cleaner/
bfg --delete-files .env
git push --force-with-lease
```

---

## 🔐 Configuração Segura

### Desenvolvimento Local

```bash
# Copie o arquivo de exemplo
cp .env.example .env

# Edite com suas chaves REAIS
nano .env  # Adicione LLM_API_KEY, etc
```

**Nunca faça commit de `.env`!**

### Produção (Docker)

```bash
# Use secrets gerenciados pelo Docker
docker secret create llm_api_key -
  # Cola a chave e pressiona Ctrl+D

# No docker-compose.yml:
services:
  backend:
    secrets:
      - llm_api_key
    environment:
      LLM_API_KEY_FILE: /run/secrets/llm_api_key

secrets:
  llm_api_key:
    external: true
```

### Produção (Cloud)

**AWS:**
```bash
# Armazene em AWS Secrets Manager
aws secretsmanager create-secret \
  --name balloon-os/llm-api-key \
  --secret-string sk-xxx...

# Sua aplicação lê:
import boto3
client = boto3.client('secretsmanager')
secret = client.get_secret_value(SecretId='balloon-os/llm-api-key')
API_KEY = secret['SecretString']
```

**Azure:**
```bash
# Use Azure Key Vault
az keyvault secret set \
  --vault-name balloon-os-vault \
  --name llm-api-key \
  --value sk-xxx...

# Código Python:
from azure.identity import DefaultAzureCredential
from azure.keyvault.secrets import SecretClient

credential = DefaultAzureCredential()
client = SecretClient(vault_url="https://balloon-os-vault.vault.azure.net/", credential=credential)
secret = client.get_secret("llm-api-key")
API_KEY = secret.value
```

**Google Cloud:**
```bash
# Use Secret Manager
gcloud secrets create llm-api-key --data-file=-

# Código Python:
from google.cloud import secretmanager

client = secretmanager.SecretManagerServiceClient()
secret_name = f"projects/123456/secrets/llm-api-key/versions/latest"
response = client.access_secret_version(request={"name": secret_name})
API_KEY = response.payload.data.decode("UTF-8")
```

---

## 📝 Validação de Entrada

### Nunca Confie em Input de Usuário

```python
# ❌ RUIM - SQL Injection!
user_message = request.json.get("message")
query = f"SELECT * FROM users WHERE name = '{user_message}'"

# ✅ BOM - Parameterized query
from sqlalchemy import text
query = text("SELECT * FROM users WHERE name = :name")
result = session.execute(query, {"name": user_message})

# ✅ BOM - Validação com Pydantic
from pydantic import BaseModel, validator

class Message(BaseModel):
    message: str
    
    @validator('message')
    def validate_message(cls, v):
        if len(v) > 5000:
            raise ValueError('Mensagem muito longa')
        if '<script>' in v.lower():
            raise ValueError('Conteúdo suspeito')
        return v
```

### Whitelist de Caracteres

```python
import re

def sanitize_number(number: str) -> str:
    """Remove caracteres que não são dígitos"""
    cleaned = re.sub(r'\D', '', number)
    
    if not cleaned or len(cleaned) < 10:
        raise ValueError("Número inválido")
    
    return cleaned
```

---

## 🔑 Gerenciamento de Credenciais

### Chaves que NUNCA devem estar no código

- OpenAI API Key
- Senhas do banco de dados
- Tokens JWT
- Chaves SSH/PEM
- Webhooks secrets
- Tokens de webhook

### Se Vazar uma Chave

```bash
# 1. Revogue IMEDIATAMENTE
# Ex: No dashboard OpenAI, delete a chave

# 2. Remove do git history:
git rm --cached .env
git commit --amend --no-edit
git push --force-with-lease

# 3. Ou use BFG Repo Cleaner:
bfg --replace-text passwords.txt .
git reflog expire --all --expire=now
git gc --prune=now --aggressive

# 4. Verifique se foi removido:
git log --all --full-history -- .env
```

---

## 🛡️ Autenticação & Autorização

### Proteja suas Rotas

```python
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthCredential

security = HTTPBearer()

async def verify_token(credentials: HTTPAuthCredential = Depends(security)):
    token = credentials.credentials
    # Valide o token
    if not validate_jwt(token):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token"
        )
    return token

@app.post("/webhook")
async def webhook(req: Message, token = Depends(verify_token)):
    # Rota protegida
    ...
```

### Rate Limiting

```python
from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter

@app.post("/webhook")
@limiter.limit("100/minute")
async def webhook(request: Request, ...):
    ...
```

---

## 🔍 Logging Seguro

### Nunca logue dados sensíveis

```python
import logging

logger = logging.getLogger(__name__)

# ❌ RUIM
logger.info(f"API Key: {api_key}")

# ✅ BOM
logger.info(f"API Key: {api_key[-4:]}")  # Últimos 4 chars

# ✅ BOM - Redact função
def redact_sensitive(text: str) -> str:
    """Remove dados sensíveis antes de logar"""
    import re
    text = re.sub(r'sk-\S+', '[REDACTED]', text)
    text = re.sub(r'Bearer \S+', '[REDACTED]', text)
    return text

logger.info(f"Request: {redact_sensitive(str(request))}")
```

---

## 🔐 HTTPS/TLS

### Desenvolvimento

```bash
# Gere certificado auto-assinado
openssl req -x509 -newkey rsa:4096 -nodes \
  -out cert.pem -keyout key.pem -days 365
```

### Produção

**Use Let's Encrypt (Grátis):**

```bash
# Com Certbot
sudo apt-get install certbot python3-certbot-nginx
sudo certbot certonly --standalone -d seu-dominio.com

# Configure no Nginx:
server {
    listen 443 ssl;
    ssl_certificate /etc/letsencrypt/live/seu-dominio.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/seu-dominio.com/privkey.pem;
    
    location / {
        proxy_pass http://localhost:8000;
    }
}
```

---

## 🚨 Segurança do Docker

### Dockerfile Seguro

```dockerfile
# ✅ BOM
FROM python:3.11-slim

# Não rode como root
RUN useradd -m appuser

# Cópia segura
COPY --chown=appuser . /app
WORKDIR /app

# Instale dependências
RUN pip install --no-cache-dir -r requirements.txt

USER appuser

EXPOSE 8000
CMD ["uvicorn", "src.main:app"]
```

### Docker Compose Seguro

```yaml
services:
  backend:
    image: balloon-os-backend
    environment:
      # Não coloque secrets aqui!
      LOG_LEVEL: INFO
    # Leia secrets de arquivo:
    env_file:
      - .env.prod  # NÃO comite!
    # Ou use secrets:
    secrets:
      - llm_api_key
    # Limite recursos
    deploy:
      resources:
        limits:
          cpus: '1'
          memory: 512M
        reservations:
          cpus: '0.5'
          memory: 256M

secrets:
  llm_api_key:
    external: true
```

---

## 📋 Checklist de Segurança

Antes de colocar em produção:

- [ ] `.env` está em `.gitignore`
- [ ] Não há secrets no git history
- [ ] Senhas e tokens em Secret Manager
- [ ] Validação de input em todas as rotas
- [ ] Rate limiting implementado
- [ ] HTTPS/TLS configurado
- [ ] Logs não contêm dados sensíveis
- [ ] Autenticação em endpoints críticos
- [ ] CORS configurado corretamente
- [ ] Dependências atualizadas (`pip audit`, `npm audit`)
- [ ] Firewall restringido a portas necessárias
- [ ] Backups configurados
- [ ] Monitoramento e alertas ativados

---

## 🔗 Recursos

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [PEP 8 Security](https://pep8.org/)
- [AWS Security Best Practices](https://docs.aws.amazon.com/security/)
- [Azure Security Center](https://docs.microsoft.com/en-us/azure/security-center/)

---

**Mantenha seu projeto seguro!** 🔒
