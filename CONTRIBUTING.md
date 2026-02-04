# Guia de Contribuição - Balloon OS

Obrigado por querer contribuir! 🙏 Este documento explica como fazer isso corretamente.

## Código de Conduta

Seja respeitoso, inclusivo e construtivo. Rejeição de PR não é pessoal - é sobre qualidade do código.

## Começando

### 1. Setup de Desenvolvimento

```bash
# Clone seu fork
git clone https://github.com/seu-usuario/balloon-os.git
cd balloon-os

# Configure o remoto upstream
git remote add upstream https://github.com/original/balloon-os.git

# Crie virtual environment (Python)
python -m venv venv
source venv/bin/activate  # ou: venv\Scripts\activate (Windows)

# Instale dependências
pip install -r backend-core/requirements.txt
cd whatsapp-engine && npm install
```

### 2. Crie uma Branch

```bash
# Atualize seu main
git fetch upstream
git checkout main
git merge upstream/main

# Crie sua feature branch
git checkout -b feature/sua-feature-aqui
```

## Padrões de Código

### Python

```python
# ✅ BOM
def process_message(message: str) -> dict:
    """Processa mensagem com IA."""
    if not message:
        raise ValueError("Mensagem não pode estar vazia")
    
    result = call_llm(message)
    return {"status": "success", "result": result}

# ❌ RUIM
def process(msg):
    res = call_llm(msg)
    return res
```

**Checklist:**
- [ ] Type hints em funções
- [ ] Docstrings em funções/classes
- [ ] Segue PEP 8
- [ ] Testes incluídos
- [ ] Sem hardcoded secrets

### JavaScript

```javascript
// ✅ BOM
async function sendMessage(chatId, message) {
  try {
    const chat = await client.getChatById(chatId);
    await chat.sendStateTyping();
    
    await new Promise(resolve => setTimeout(resolve, 1000));
    await client.sendMessage(chatId, message);
    
    return { status: 'sent' };
  } catch (error) {
    logger.error('Failed to send:', error);
    throw error;
  }
}

// ❌ RUIM
function send(id, msg) {
  client.sendMessage(id, msg);
}
```

**Checklist:**
- [ ] Segue StandardJS
- [ ] Error handling
- [ ] Async/await (não callbacks)
- [ ] Sem console.log em produção

## Processo de PR

### 1. Commit com Mensagens Descritivas

```bash
# ✅ BOM
git commit -m "feat: adiciona integração com OpenAI GPT-4"
git commit -m "fix: corrige bug de encoding em mensagens"
git commit -m "docs: adiciona guia de setup LLM"

# ❌ RUIM
git commit -m "update stuff"
git commit -m "fix bug"
```

**Padrão:**
- `feat:` - Nova feature
- `fix:` - Bug fix
- `docs:` - Documentação
- `refactor:` - Refatoração
- `test:` - Testes
- `chore:` - Dependências, builds, etc

### 2. Push e Abra PR

```bash
git push origin feature/sua-feature-aqui
```

**Título do PR:** `feat: descrição clara do que foi feito`

**Descrição:**
```markdown
## Descrição
O que essa PR faz?

## Tipo
- [ ] Feature
- [ ] Bug fix
- [ ] Documentação

## Testes
Como testar essa mudança?

## Checklist
- [ ] Código segue padrões
- [ ] Testes passam
- [ ] Documentação atualizada
- [ ] Sem secrets/credenciais
```

## Testes

```bash
# Python
cd backend-core
pytest

# JavaScript  
cd whatsapp-engine
npm test
```

**Sempre inclua testes!**

## Segurança

⚠️ **NUNCA faça commit de:**
- `.env` ou credenciais
- Chaves API
- Tokens
- Informações pessoais

✅ **SEMPRE:**
- Use `.env.example` como template
- Adicione ao `.gitignore`
- Valide inputs de usuários

## Documentação

Se adicionar features, atualize:
- `README.md` - Overview
- `docs/` - Detalhes técnicos
- Inline comments para lógica complexa

## Dúvidas?

- 📖 Leia [README.md](../README.md)
- 🐛 Abra uma [Issue](https://github.com/seu-usuario/balloon-os/issues)
- 💬 Participe das [Discussions](https://github.com/seu-usuario/balloon-os/discussions)

---

**Obrigado por contribuir para o Balloon OS! 🎈**
