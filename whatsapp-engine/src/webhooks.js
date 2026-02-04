import axios from 'axios';

/**
 * Setup webhook handlers for WhatsApp messages
 */
export const setupWebhooks = (app, whatsappClient, backendUrl) => {
  // Listen for incoming messages
  whatsappClient.on('message', async (message) => {
    try {
      console.log(`📨 Message from ${message.from}: ${message.body}`);

      // Dispatch to backend
      await axios.post(`${backendUrl}/api/v1/webhooks/message`, {
        from: message.from,
        body: message.body,
        timestamp: message.timestamp,
        isGroup: message.isGroupMsg,
      });
    } catch (error) {
      console.error('❌ Failed to dispatch webhook:', error.message);
    }
  });

  // Webhook endpoint to send messages back to WhatsApp
  app.post('/webhooks/send', async (req, res) => {
    try {
      const { phone, message } = req.body;

      // Send message via WhatsApp
      const chat = await whatsappClient.getChatById(`${phone}@c.us`);
      await chat.sendMessage(message);

      res.json({ success: true, message: 'Message sent' });
    } catch (error) {
      console.error('❌ Failed to send message:', error.message);
      res.status(500).json({ success: false, error: error.message });
    }
  });
};

export default setupWebhooks;
