import { Server } from 'socket.io';
import encryptionService from './encryption.js';

/**
 * Sistema de Real-Time com WebSockets
 * Similar ao que WhatsApp usa para mensagens instantâneas
 */

export class RealtimeService {
  constructor(httpServer, corsOrigin) {
    const allowedOrigins = Array.isArray(corsOrigin) ? corsOrigin : [corsOrigin];

    this.io = new Server(httpServer, {
      cors: {
        origin: allowedOrigins,
        methods: ['GET', 'POST'],
        credentials: true
      },
      // Otimizações de performance
      transports: ['websocket', 'polling'],
      pingInterval: 25000,
      pingTimeout: 60000,
      maxHttpBufferSize: 1e6 // 1MB
    });

    // Armazenar usuários conectados
    this.connectedUsers = new Map();
    
    // Armazenar mensagens em fila para offline
    this.messageQueue = new Map();

    this.setupEventHandlers();
  }

  setupEventHandlers() {
    this.io.on('connection', (socket) => {
      console.log(`📱 Novo usuário conectado: ${socket.id}`);

      // Usuário entra online
      socket.on('user:online', (userData) => {
        this.connectedUsers.set(userData.userId, {
          socketId: socket.id,
          name: userData.name,
          avatar: userData.avatar,
          status: 'online',
          lastSeen: new Date()
        });

        // Notificar outros usuários que este entrou online
        socket.broadcast.emit('user:status-changed', {
          userId: userData.userId,
          status: 'online',
          name: userData.name
        });

        // Entregar mensagens na fila
        this.deliverQueuedMessages(userData.userId);
      });

      // Receber mensagem
      socket.on('message:send', (messageData) => {
        this.handleMessageSend(socket, messageData);
      });

      // Typing indicator (para mostrar "digitando...")
      socket.on('user:typing', (data) => {
        socket.to(data.recipientId).emit('user:typing', {
          userId: data.userId,
          isTyping: data.isTyping
        });
      });

      // Leitura de mensagem
      socket.on('message:read', (data) => {
        socket.to(data.senderId).emit('message:read', {
          messageId: data.messageId,
          readAt: new Date()
        });
      });

      // Chamada de voz/vídeo
      socket.on('call:initiate', (callData) => {
        this.initiateCall(socket, callData);
      });

      // Desconexão
      socket.on('disconnect', () => {
        this.handleDisconnect(socket);
      });
    });
  }

  handleMessageSend(socket, messageData) {
    const {
      senderId,
      recipientId,
      content,
      type = 'text',
      sharedSecret
    } = messageData;

    const messageId = this.generateMessageId();
    const timestamp = new Date();

    // Criptografar mensagem
    const encryptedContent = encryptionService.encryptMessage(content, sharedSecret);

    const message = {
      id: messageId,
      senderId,
      recipientId,
      content: encryptedContent,
      type,
      timestamp,
      status: 'sent',
      hmac: encryptionService.calculateHMAC(encryptedContent, sharedSecret)
    };

    const recipientSocket = this.getSocketByUserId(recipientId);

    if (recipientSocket) {
      // Usuário online - entregar imediatamente
      recipientSocket.emit('message:received', {
        ...message,
        status: 'delivered'
      });

      socket.emit('message:status', {
        messageId,
        status: 'delivered',
        timestamp
      });
    } else {
      // Usuário offline - adicionar à fila
      this.queueMessage(recipientId, message);

      socket.emit('message:status', {
        messageId,
        status: 'sent',
        timestamp
      });
    }

    // Log para análise
    console.log(`💬 Mensagem enviada: ${messageId} de ${senderId} para ${recipientId}`);
  }

  initiateCall(socket, callData) {
    const { callerId, callerName, recipientId, callType = 'audio' } = callData;
    const callId = this.generateCallId();

    const recipientSocket = this.getSocketByUserId(recipientId);

    if (recipientSocket) {
      recipientSocket.emit('call:incoming', {
        callId,
        callerId,
        callerName,
        callType,
        timestamp: new Date()
      });

      socket.emit('call:initiated', {
        callId,
        recipientId,
        status: 'ringing'
      });
    } else {
      socket.emit('call:failed', {
        reason: 'Usuário offline'
      });
    }
  }

  handleDisconnect(socket) {
    // Remover usuário dos conectados
    for (const [userId, userInfo] of this.connectedUsers) {
      if (userInfo.socketId === socket.id) {
        this.connectedUsers.delete(userId);
        
        socket.broadcast.emit('user:status-changed', {
          userId,
          status: 'offline',
          lastSeen: new Date()
        });

        console.log(`📵 Usuário desconectado: ${userId}`);
        break;
      }
    }
  }

  queueMessage(userId, message) {
    if (!this.messageQueue.has(userId)) {
      this.messageQueue.set(userId, []);
    }
    this.messageQueue.get(userId).push(message);
  }

  deliverQueuedMessages(userId) {
    const messages = this.messageQueue.get(userId);
    if (messages && messages.length > 0) {
      const userSocket = this.getSocketByUserId(userId);
      if (userSocket) {
        messages.forEach(msg => {
          userSocket.emit('message:received', {
            ...msg,
            status: 'delivered'
          });
        });
        this.messageQueue.delete(userId);
        console.log(`📬 Entregues ${messages.length} mensagens para ${userId}`);
      }
    }
  }

  getSocketByUserId(userId) {
    const userInfo = this.connectedUsers.get(userId);
    return userInfo ? this.io.sockets.sockets.get(userInfo.socketId) : null;
  }

  getUserStatus(userId) {
    const userInfo = this.connectedUsers.get(userId);
    return userInfo ? userInfo.status : 'offline';
  }

  getAllConnectedUsers() {
    return Array.from(this.connectedUsers.values());
  }

  generateMessageId() {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  generateCallId() {
    return `call_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  getIO() {
    return this.io;
  }
}
