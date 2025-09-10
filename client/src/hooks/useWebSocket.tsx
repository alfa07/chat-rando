import { useState, useEffect, useRef, useCallback } from 'react';
import { type WSMessage, type ChatMessage, type ChatUser } from '@shared/schema';

interface WebSocketState {
  isConnected: boolean;
  messages: ChatMessage[];
  currentUser: ChatUser | null;
  userCount: number;
  typingUsers: ChatUser[];
  error: string | null;
}

export function useWebSocket() {
  const [state, setState] = useState<WebSocketState>({
    isConnected: false,
    messages: [],
    currentUser: null,
    userCount: 0,
    typingUsers: [],
    error: null,
  });

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();
  const typingTimeoutRef = useRef<NodeJS.Timeout>();

  const connect = useCallback(() => {
    try {
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setState(prev => ({ ...prev, isConnected: true, error: null }));
        console.log('Connected to WebSocket');
      };

      ws.onmessage = (event) => {
        try {
          const message: WSMessage = JSON.parse(event.data);
          
          switch (message.type) {
            case 'message_history':
              setState(prev => ({
                ...prev,
                messages: message.data,
              }));
              break;

            case 'user_info':
              setState(prev => ({
                ...prev,
                currentUser: message.data,
              }));
              break;

            case 'message':
              setState(prev => ({
                ...prev,
                messages: [...prev.messages, message.data],
              }));
              break;

            case 'user_joined':
              // Could show notification
              console.log(`${message.data.username} joined the chat`);
              break;

            case 'user_left':
              // Could show notification
              console.log(`${message.data.username} left the chat`);
              // Remove from typing users if they were typing
              setState(prev => ({
                ...prev,
                typingUsers: prev.typingUsers.filter(user => user.id !== message.data.id),
              }));
              break;

            case 'user_count':
              setState(prev => ({
                ...prev,
                userCount: message.data.count,
              }));
              break;

            case 'typing':
              setState(prev => {
                const newTypingUsers = prev.typingUsers.filter(user => user.id !== message.data.userId);
                if (message.data.isTyping) {
                  newTypingUsers.push({
                    id: message.data.userId,
                    username: message.data.username,
                    isTyping: true,
                  });
                }
                return {
                  ...prev,
                  typingUsers: newTypingUsers,
                };
              });
              break;

            case 'error':
              setState(prev => ({
                ...prev,
                error: message.data.message,
              }));
              break;

            default:
              console.log('Unknown message type:', message.type);
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      ws.onclose = () => {
        setState(prev => ({ ...prev, isConnected: false }));
        console.log('Disconnected from WebSocket');
        
        // Attempt to reconnect after 3 seconds
        reconnectTimeoutRef.current = setTimeout(() => {
          console.log('Attempting to reconnect...');
          connect();
        }, 3000);
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        setState(prev => ({
          ...prev,
          error: 'Connection error occurred',
        }));
      };

    } catch (error) {
      console.error('Error creating WebSocket connection:', error);
      setState(prev => ({
        ...prev,
        error: 'Failed to connect to chat server',
      }));
    }
  }, []);

  const sendMessage = useCallback((content: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      const message: WSMessage = {
        type: 'message',
        data: { content },
        timestamp: new Date().toISOString(),
      };
      wsRef.current.send(JSON.stringify(message));
    }
  }, []);

  const sendTyping = useCallback((isTyping: boolean) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      const message: WSMessage = {
        type: 'typing',
        data: { isTyping },
        timestamp: new Date().toISOString(),
      };
      wsRef.current.send(JSON.stringify(message));
    }
  }, []);

  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  useEffect(() => {
    connect();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [connect]);

  return {
    ...state,
    sendMessage,
    sendTyping,
    clearError,
    reconnect: connect,
  };
}
