import { Client, LocalAuth } from 'whatsapp-web.js';

/**
 * Initialize WhatsApp Web client with session persistence
 */
export const createWhatsAppClient = () => {
  const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    },
  });

  client.on('ready', () => {
    console.log('✓ WhatsApp client is ready');
  });

  client.on('auth_failure', (msg) => {
    console.error('✗ Authentication failed:', msg);
  });

  client.on('disconnected', (reason) => {
    console.warn('Client disconnected:', reason);
  });

  return client;
};

export default createWhatsAppClient;
