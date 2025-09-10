import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertMessageSchema, type WSMessage, type ChatUser } from "@shared/schema";
import { randomUUID } from "crypto";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // Initialize WebSocket server
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  // Store WebSocket connections with user info
  const connections = new Map<WebSocket, ChatUser>();

  // Helper function to broadcast to all connected clients
  function broadcast(message: WSMessage, excludeConnection?: WebSocket) {
    const messageStr = JSON.stringify(message);
    wss.clients.forEach((client) => {
      if (client !== excludeConnection && client.readyState === WebSocket.OPEN) {
        client.send(messageStr);
      }
    });
  }

  // Helper function to generate random username
  function generateUsername(): string {
    const adjectives = ['Cool', 'Smart', 'Quick', 'Bright', 'Lucky', 'Happy', 'Clever', 'Swift'];
    const nouns = ['User', 'Guest', 'Friend', 'Visitor', 'Member', 'Person', 'Chatter', 'Buddy'];
    const adjective = adjectives[Math.floor(Math.random() * adjectives.length)];
    const noun = nouns[Math.floor(Math.random() * nouns.length)];
    const number = Math.floor(Math.random() * 9999);
    return `${adjective}_${noun}_${number}`;
  }

  wss.on('connection', async (ws) => {
    // Generate user for this connection
    const user: ChatUser = {
      id: randomUUID(),
      username: generateUsername(),
      isTyping: false,
    };

    connections.set(ws, user);
    storage.addActiveUser(user);

    console.log(`User ${user.username} connected`);

    // Send recent messages to new user
    const recentMessages = await storage.getRecentMessages(20);
    ws.send(JSON.stringify({
      type: 'message_history',
      data: recentMessages,
      timestamp: new Date().toISOString(),
    }));

    // Send user info to the new connection
    ws.send(JSON.stringify({
      type: 'user_info',
      data: user,
      timestamp: new Date().toISOString(),
    }));

    // Broadcast user joined to others
    broadcast({
      type: 'user_joined',
      data: user,
      timestamp: new Date().toISOString(),
    }, ws);

    // Broadcast updated user count
    broadcast({
      type: 'user_count',
      data: { count: wss.clients.size },
      timestamp: new Date().toISOString(),
    });

    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString()) as WSMessage;

        switch (message.type) {
          case 'message':
            // Validate message content
            const validation = insertMessageSchema.safeParse({
              content: message.data.content,
              userId: user.id,
              username: user.username,
            });

            if (!validation.success) {
              ws.send(JSON.stringify({
                type: 'error',
                data: { message: 'Invalid message format' },
                timestamp: new Date().toISOString(),
              }));
              return;
            }

            // Store message
            const savedMessage = await storage.addMessage(validation.data);

            // Broadcast message to all clients
            broadcast({
              type: 'message',
              data: savedMessage,
              timestamp: new Date().toISOString(),
            });
            break;

          case 'typing':
            // Update typing status
            storage.updateUserTyping(user.id, message.data.isTyping);
            
            // Broadcast typing status to others
            broadcast({
              type: 'typing',
              data: {
                userId: user.id,
                username: user.username,
                isTyping: message.data.isTyping,
              },
              timestamp: new Date().toISOString(),
            }, ws);
            break;

          default:
            console.log('Unknown message type:', message.type);
        }
      } catch (error) {
        console.error('Error processing message:', error);
        ws.send(JSON.stringify({
          type: 'error',
          data: { message: 'Error processing message' },
          timestamp: new Date().toISOString(),
        }));
      }
    });

    ws.on('close', () => {
      const user = connections.get(ws);
      if (user) {
        console.log(`User ${user.username} disconnected`);
        
        connections.delete(ws);
        storage.removeActiveUser(user.id);

        // Broadcast user left to others
        broadcast({
          type: 'user_left',
          data: user,
          timestamp: new Date().toISOString(),
        });

        // Broadcast updated user count
        broadcast({
          type: 'user_count',
          data: { count: wss.clients.size },
          timestamp: new Date().toISOString(),
        });
      }
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  });

  // REST API endpoint to get chat history (optional)
  app.get('/api/messages', async (req, res) => {
    try {
      const messages = await storage.getRecentMessages(50);
      res.json(messages);
    } catch (error) {
      console.error('Error fetching messages:', error);
      res.status(500).json({ error: 'Failed to fetch messages' });
    }
  });

  return httpServer;
}
