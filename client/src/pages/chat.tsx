import { useState, useRef, useEffect } from 'react';
import { useWebSocket } from '@/hooks/useWebSocket';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { AlertCircle, Send, Settings, MessageCircle, Users, Wifi, WifiOff } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

function formatTime(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(date));
}

function generateAvatarColor(username: string): string {
  const colors = [
    'from-blue-500 to-purple-600',
    'from-green-500 to-teal-600',
    'from-pink-500 to-rose-600',
    'from-indigo-500 to-blue-600',
    'from-orange-500 to-red-600',
    'from-purple-500 to-pink-600',
    'from-teal-500 to-cyan-600',
    'from-yellow-500 to-orange-600',
  ];
  const hash = username.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
  return colors[hash % colors.length];
}

function getUserInitials(username: string): string {
  return username.slice(0, 2).toUpperCase();
}

export default function Chat() {
  const {
    isConnected,
    messages,
    currentUser,
    userCount,
    typingUsers,
    error,
    sendMessage,
    sendTyping,
    clearError,
    reconnect,
  } = useWebSocket();

  const [messageText, setMessageText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = () => {
    const text = messageText.trim();
    if (text && isConnected) {
      sendMessage(text);
      setMessageText('');
      handleTypingStop();
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  };

  const handleTypingStart = () => {
    if (!isTyping) {
      setIsTyping(true);
      sendTyping(true);
    }
    
    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    // Set new timeout to stop typing after 3 seconds
    typingTimeoutRef.current = setTimeout(() => {
      handleTypingStop();
    }, 3000);
  };

  const handleTypingStop = () => {
    if (isTyping) {
      setIsTyping(false);
      sendTyping(false);
    }
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
  };

  const handleInputChange = (value: string) => {
    setMessageText(value);
    
    if (value.trim()) {
      handleTypingStart();
    } else {
      handleTypingStop();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const autoResize = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  };

  return (
    <div className="flex flex-col h-screen max-w-4xl mx-auto bg-card shadow-lg">
      {/* Header */}
      <header className="flex items-center justify-between p-4 border-b border-border bg-card">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center" data-testid="app-logo">
            <MessageCircle className="text-primary-foreground" size={16} />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-foreground" data-testid="app-title">Chat Rando</h1>
            <p className="text-xs text-muted-foreground" data-testid="connection-status">
              {isConnected ? (
                <>
                  Connected • <span data-testid="user-count">{userCount}</span> users online
                </>
              ) : (
                'Disconnected'
              )}
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-2">
            {isConnected ? (
              <Wifi className="w-4 h-4 text-green-500" data-testid="status-connected" />
            ) : (
              <WifiOff className="w-4 h-4 text-red-500" data-testid="status-disconnected" />
            )}
            <span className="text-sm text-muted-foreground hidden sm:inline" data-testid="status-text">
              {isConnected ? 'Online' : 'Offline'}
            </span>
          </div>
          
          <Button variant="ghost" size="sm" data-testid="button-settings">
            <Settings size={16} />
          </Button>
        </div>
      </header>

      {/* Welcome message */}
      {currentUser && (
        <div className="p-4 bg-muted/50 border-b border-border" data-testid="welcome-message">
          <p className="text-center text-sm text-muted-foreground">
            <AlertCircle className="inline w-4 h-4 mr-1" />
            Welcome to Chat Rando! You are now connected as{' '}
            <span className="font-medium text-foreground" data-testid="current-username">
              {currentUser.username}
            </span>
          </p>
        </div>
      )}

      {/* Error notification */}
      {error && (
        <Alert variant="destructive" className="m-4" data-testid="error-notification">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            {error}
            <Button
              variant="ghost"
              size="sm"
              onClick={clearError}
              className="ml-2"
              data-testid="button-dismiss-error"
            >
              ×
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4" data-testid="messages-container">
        {messages.map((message) => {
          const isOwnMessage = currentUser?.id === message.userId;
          const avatarColor = generateAvatarColor(message.username);
          const userInitials = getUserInitials(message.username);

          return (
            <div
              key={message.id}
              className={`flex items-start space-x-3 ${isOwnMessage ? 'flex-row-reverse space-x-reverse' : ''}`}
              data-testid={`message-${message.id}`}
            >
              <div
                className={`w-8 h-8 bg-gradient-to-br ${avatarColor} rounded-full flex items-center justify-center flex-shrink-0`}
                data-testid={`avatar-${message.userId}`}
              >
                <span className="text-white text-xs font-medium">
                  {userInitials}
                </span>
              </div>
              <div className={`flex-1 min-w-0 ${isOwnMessage ? 'text-right' : ''}`}>
                <div className={`flex items-center space-x-2 mb-1 ${isOwnMessage ? 'justify-end' : ''}`}>
                  {!isOwnMessage && (
                    <span className="text-sm font-medium text-foreground" data-testid={`username-${message.userId}`}>
                      {message.username}
                    </span>
                  )}
                  <span className="text-xs text-muted-foreground" data-testid={`timestamp-${message.id}`}>
                    {formatTime(message.timestamp)}
                  </span>
                  {isOwnMessage && (
                    <span className="text-sm font-medium text-foreground" data-testid="current-user-label">
                      You
                    </span>
                  )}
                </div>
                <div
                  className={`rounded-lg p-3 max-w-xs sm:max-w-md inline-block ${
                    isOwnMessage
                      ? 'bg-primary text-primary-foreground rounded-tr-sm'
                      : 'bg-secondary text-secondary-foreground rounded-tl-sm'
                  }`}
                  data-testid={`message-content-${message.id}`}
                >
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                </div>
              </div>
            </div>
          );
        })}

        {/* Typing indicators */}
        {typingUsers.map((user) => (
          <div key={user.id} className="flex items-start space-x-3" data-testid={`typing-${user.id}`}>
            <div
              className={`w-8 h-8 bg-gradient-to-br ${generateAvatarColor(user.username)} rounded-full flex items-center justify-center flex-shrink-0 opacity-50`}
            >
              <span className="text-white text-xs font-medium">
                {getUserInitials(user.username)}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2 mb-1">
                <span className="text-sm font-medium text-muted-foreground">
                  {user.username}
                </span>
              </div>
              <div className="bg-secondary rounded-lg rounded-tl-sm p-3 w-16 flex items-center justify-center">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
              </div>
            </div>
          </div>
        ))}

        <div ref={messagesEndRef} />
      </div>

      {/* Message input */}
      <div className="border-t border-border bg-card">
        <div className="p-4">
          <div className="flex items-end space-x-3">
            <div className="flex-1">
              <div className="relative">
                <Textarea
                  ref={textareaRef}
                  placeholder="Type your message..."
                  value={messageText}
                  onChange={(e) => {
                    handleInputChange(e.target.value);
                    autoResize();
                  }}
                  onKeyDown={handleKeyDown}
                  className="resize-none min-h-[3rem] pr-16"
                  maxLength={1000}
                  data-testid="input-message"
                />
                <div className="absolute right-3 bottom-3 text-xs text-muted-foreground" data-testid="char-count">
                  <span className={messageText.length > 950 ? 'text-destructive' : ''}>
                    {messageText.length}
                  </span>/1000
                </div>
              </div>
            </div>
            
            <Button
              onClick={handleSendMessage}
              disabled={!messageText.trim() || !isConnected}
              className="px-6 py-3 flex items-center space-x-2"
              data-testid="button-send"
            >
              <Send size={16} />
              <span className="hidden sm:inline">Send</span>
            </Button>
          </div>
          
          <div className="flex items-center justify-between mt-2">
            <div className="text-xs text-muted-foreground">
              Press Enter to send, Shift+Enter for new line
            </div>
            
            {!isConnected && (
              <Button
                variant="outline"
                size="sm"
                onClick={reconnect}
                className="text-xs"
                data-testid="button-reconnect"
              >
                Reconnect
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
