// --- AREA DE IMPORTS (O #include do C) ---
const { Client, LocalAuth } = require('whatsapp-web.js'); // A lib que simula o navegador
const qrcode = require('qrcode-terminal'); // Lib para desenhar no terminal
const express = require('express'); // Lib para criar o servidor Web (HTTP)
const axios = require('axios'); // <--- ADICIONE ESTA LINHA QUE FALTOU
// --- CONFIGURAÇÃO DO SERVIDOR ---
const app = express();
app.use(express.json()); // Habilita ler JSON no corpo das requisições

// --- INICIALIZAÇÃO DO CLIENTE WHATSAPP ---
// Aqui estamos configurando o "Chrome Headless"
const client = new Client({
    authStrategy: new LocalAuth(), // Salva a sessão em pasta local para não pedir QR Code sempre
    puppeteer: {
        headless: true, // Roda sem janela (economiza RAM)
        // Args do Linux para rodar dentro do Docker sem crashar
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    }
});

// --- EVENTO: QR Code gerado ---
// É disparado quando o site do WhatsApp pede login
client.on('qr', (qr) => {
    console.log('QR RECEIVED', qr);
    qrcode.generate(qr, { small: true });
});

// --- EVENTO: Pronto ---
// Disparado quando a conexão estabiliza
client.on('ready', () => {
    console.log('✅ WhatsApp Conectado e Pronto!');
    console.log('🚀 Engine rodando. Aguardando mensagens...');
});

// --- EVENTO: Mensagem Recebida (A INTERRUPÇÃO PRINCIPAL) ---
client.on('message', async msg => {
    try {
        // Ignora status (stories) para não poluir
        if (msg.from === 'status@broadcast') return;

        const contact = await msg.getContact();
        const chat = await msg.getChat();

        const senderName = contact.pushname || contact.number;
        const fromNumber = contact.id.user;

        // Log visual no terminal (igual você já tem)
        console.log(`[Node] Msg de ${senderName} em ${chat.name}: ${msg.body}`);

        // --- AQUI ACONTECE A MÁGICA ---
        // Montamos o pacote de dados limpo para o Python
        const payload = {
            sender_id: fromNumber,      // Quem mandou (5561...)
            sender_name: senderName,    // Nome (Fulano)
            chat_id: chat.id._serialized, // ID técnico do chat
            is_group: chat.isGroup,     // É grupo? true/false
            message: msg.body,          // O texto "tô chegando"
            has_media: msg.hasMedia     // Tem foto?
        };

        // Enviamos para o endereço interno do Docker (backend na porta 8000)
        // O endereço 'http://backend:8000' funciona porque o Docker resolve o nome do serviço
        await axios.post('http://backend:8000/webhook', payload);
        console.log('   ↳ Enviado para o Python com sucesso! 🐍');

    } catch (error) {
        // Se o Python estiver desligado, vai dar erro aqui, mas o Node não cai
        console.error('Erro ao enviar para API:', error.message);
    }
});
// --- ROTA DE ENVIO DE MENSAGEM (O Python chama aqui) ---
app.post('/send', async (req, res) => {
    const { number, message } = req.body;

    try {
        // Formata o número para o padrão do WhatsApp (c.us é para contatos, g.us para grupos)
        // Se o número não tiver @c.us, a gente coloca.
        const chatId = number.includes('@') ? number : `${number}@c.us`;

        console.log(`[Node] Tentando enviar para ${chatId}: "${message}"`);

        // --- HUMANIZAÇÃO BÁSICA (Evitar Banimento) ---

        // 1. Simula que está digitando...
        const chat = await client.getChatById(chatId);
        await chat.sendStateTyping();

        // 2. Espera um tempo aleatório (entre 1 e 3 segundos)
        const delay = Math.floor(Math.random() * 2000) + 1000;
        await new Promise(resolve => setTimeout(resolve, delay));

        // 3. Envia a mensagem
        await client.sendMessage(chatId, message);

        console.log('   ✅ Enviado com sucesso!');
        res.json({ status: 'sent' });

    } catch (error) {
        console.error('Erro ao enviar:', error);
        res.status(500).json({ error: 'Failed to send message' });
    }
});

// --- INICIALIZA TUDO ---
client.initialize(); // Liga o bot

// Sobe o servidor HTTP para o Python poder falar com a gente no futuro
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`📡 Server Node ouvindo na porta ${PORT}`));