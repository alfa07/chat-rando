import { type User, type InsertUser, type Message, type InsertMessage, type ChatUser } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Chat-specific methods
  addMessage(message: InsertMessage): Promise<Message>;
  getRecentMessages(limit?: number): Promise<Message[]>;
  
  // User session management
  addActiveUser(user: ChatUser): void;
  removeActiveUser(userId: string): void;
  getActiveUsers(): ChatUser[];
  updateUserTyping(userId: string, isTyping: boolean): void;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private messages: Message[];
  private activeUsers: Map<string, ChatUser>;

  constructor() {
    this.users = new Map();
    this.messages = [];
    this.activeUsers = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async addMessage(insertMessage: InsertMessage): Promise<Message> {
    const id = randomUUID();
    const message: Message = {
      ...insertMessage,
      id,
      timestamp: new Date(),
    };
    this.messages.push(message);
    
    // Keep only last 100 messages to prevent memory issues
    if (this.messages.length > 100) {
      this.messages = this.messages.slice(-100);
    }
    
    return message;
  }

  async getRecentMessages(limit = 50): Promise<Message[]> {
    return this.messages.slice(-limit);
  }

  addActiveUser(user: ChatUser): void {
    this.activeUsers.set(user.id, user);
  }

  removeActiveUser(userId: string): void {
    this.activeUsers.delete(userId);
  }

  getActiveUsers(): ChatUser[] {
    return Array.from(this.activeUsers.values());
  }

  updateUserTyping(userId: string, isTyping: boolean): void {
    const user = this.activeUsers.get(userId);
    if (user) {
      user.isTyping = isTyping;
      this.activeUsers.set(userId, user);
    }
  }
}

export const storage = new MemStorage();
