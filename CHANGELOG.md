# Changelog

Todas as mudanças notáveis neste projeto serão documentadas neste arquivo.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/),
e este projeto adere ao [Semantic Versioning](https://semver.org/lang/pt-BR/).

## [0.1.0] - 2026-02-04

### ✨ Adicionado
- Integração WhatsApp Web via whatsapp-web.js
- Webhook dispatcher para backend Python
- Rota POST `/send` para envio de mensagens
- Humanização de envios (delay + typing state)
- Setup FastAPI para backend
- Documentação completa (README, API docs, setup guides)
- Suporte a LLM com OpenAI
- Docker Compose para orchestração
- Validação de segurança e guia de boas práticas

### 🔄 Alterado
- (Não há versões anteriores)

### ❌ Removido
- (Não há versões anteriores)

### 🐛 Corrigido
- Erro `clearStateTyping is not a function` removido

### 🔒 Segurança
- `.gitignore` configurado para proteger secrets
- `.env.example` criado como template
- Guia de segurança em SECURITY.md

## [Unreleased]

### Planejado para 0.2.0
- [ ] LLM Integration completa
- [ ] Processamento de mídia (imagens, vídeos)
- [ ] Suporte a grupos
- [ ] Dashboard de análise
- [ ] Autenticação em endpoints
- [ ] Rate limiting

### Planejado para 0.3.0
- [ ] Processamento automático de pedidos
- [ ] Agendamento de consultas
- [ ] Catálogo de produtos
- [ ] Integrações com e-commerce (Shopify, Wix)
- [ ] Exportação de relatórios

### Planejado para 0.4.0
- [ ] Multi-tenant
- [ ] Marketplace de templates
- [ ] Analytics avançado
- [ ] Integrações com CRM (Salesforce, HubSpot)
- [ ] Webhooks customizáveis

---

## Como Reportar Bugs

Abra uma [Issue](https://github.com/seu-usuario/balloon-os/issues) com:
- Descrição clara do bug
- Passos para reproduzir
- Comportamento esperado vs. atual
- Logs relevantes
- Sua configuração (SO, versão do Python, Node.js, etc)

## Como Sugerir Features

Abra uma [Discussion](https://github.com/seu-usuario/balloon-os/discussions) com:
- Título descritivo
- Motivação/caso de uso
- Implementação sugerida (opcional)
- Exemplos de uso

---

**Versão Atual**: 0.1.0
**Última Atualização**: 04 de Fevereiro de 2026
