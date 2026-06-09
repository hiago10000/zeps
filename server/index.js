

import express from 'express';
import { createServer } from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import cors from 'cors';
import db from './database.js';
import { updateUserStatus, getUserStatus } from './status.js';
import { RealtimeService } from './realtime.js';
import cacheService from './cache.js';
import compressionService from './compression.js';
import rateLimiterService from './rate-limiter.js';
import { 
  registerUser, 
  loginUser, 
  updateUserProfile, 
  getUserById, 
  getPublicUsers,
  sendVerificationCode,
  verifyEmailCode,
  resetPassword,
  getSupportEmail,
  authMiddleware,
  verifyToken
} from './auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistPath = path.join(__dirname, 'client/dist');

const app = express();

if (fs.existsSync(clientDistPath)) {
  console.log(`📦 Frontend static assets found: ${clientDistPath}`);
  app.use(express.static(clientDistPath));
} else {
  console.warn(`⚠️ Frontend static assets not found at ${clientDistPath}. SPA routes will not be served.`);
}

app.use(cors());
app.use(express.json());
app.use(rateLimiterService.middleware(100, 60000)); // 100 requisições por minuto

// Health check route
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'online' });
});


// ========== ROTAS DE STATUS ========== 
// Atualizar status do usuário
app.put('/api/users/:id/status', async (req, res) => {
  const userId = req.params.id;
  const { status } = req.body;
  if (!status) return res.status(400).json({ message: 'Status é obrigatório' });
  try {
    const result = await updateUserStatus(userId, status);
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'Erro ao atualizar status', error: err.message });
  }
});

// Buscar status do usuário
app.get('/api/users/:id/status', async (req, res) => {
  const userId = req.params.id;
  try {
    const result = await getUserStatus(userId);
    if (result.success) res.json(result);
    else res.status(404).json(result);
  } catch (err) {
    res.status(500).json({ message: 'Erro ao buscar status', error: err.message });
  }
});



// Inicializar serviço de Realtime (WebSockets) apenas em ambiente local
console.log('🚀 ZEPS Server - Moderno e Escalável');
console.log('🔐 Criptografia End-to-End ativa');
console.log('💾 Cache Inteligente ativo');
console.log('📦 Compressão de Dados ativa');
console.log('⛔ Rate Limiting ativo');

// ========== ROTAS DE AUTENTICAÇÃO ==========

// Obter informações de suporte
app.get('/api/support/info', (req, res) => {
  try {
    const supportEmail = getSupportEmail();
    return res.status(200).json({
      email: supportEmail,
      description: 'Email de suporte ZEPS para envio de códigos de verificação e atendimento ao cliente'
    });
  } catch (error) {
    console.error('❌ Erro ao obter info de suporte:', error);
    return res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Enviar código de verificação
app.post('/api/auth/send-verification', (req, res) => {
  try {
    const { email } = req.body;
    
    console.log('📧 Requisição de verificação recebida:', email);
    
    if (!email) {
      return res.status(400).json({ message: 'Email é obrigatório' });
    }

    const result = sendVerificationCode(email);
    console.log('✅ Código enviado com sucesso');
    return res.status(200).json(result);
  } catch (error) {
    console.error('❌ Erro ao enviar verificação:', error);
    return res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Verificar código de verificação
app.post('/api/auth/verify-code', (req, res) => {
  const { email, code } = req.body;
  
  if (!email || !code) {
    return res.status(400).json({ message: 'Email e código são obrigatórios' });
  }

  const result = verifyEmailCode(email, code);
  
  if (result.success) {
    return res.status(200).json(result);
  }
  
  return res.status(400).json(result);
});

// Solicitar recuperação de conta / envio de código
app.post('/api/auth/recover-request', (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ message: 'Email é obrigatório' });
  }

  const user = db.getUserByEmail(email);
  if (!user) {
    return res.status(200).json({ success: true, message: 'Se o email existir, o código foi enviado' });
  }

  const result = sendVerificationCode(email);
  return res.status(200).json({ success: true, message: 'Código de recuperação enviado', supportEmail: result.supportEmail });
});

// Redefinir senha com código
app.post('/api/auth/reset-password', (req, res) => {
  const { email, code, newPassword } = req.body;

  if (!email || !code || !newPassword) {
    return res.status(400).json({ message: 'Email, código e nova senha são obrigatórios' });
  }

  const result = resetPassword(email, code, newPassword);
  if (result.success) {
    return res.status(200).json(result);
  }

  return res.status(400).json(result);
});

// Registrar novo usuário
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, avatar, avatarId, avatarName, bio, accountType, photoUrl, birthDate } = req.body;
  
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Nome, email e senha são obrigatórios' });
  }

  const result = registerUser(name, email, password, avatar, bio, accountType, {
    avatarId,
    avatarName,
    photoUrl,
    birthDate
  });
  
  if (result.success) {
    return res.status(201).json({ 
      user: result.user,
      token: result.token 
    });
  }
  
  return res.status(400).json({ message: result.message });
});

// Login
app.post('/api/auth/login', (req, res) => {
  console.log('\nLOGIN REQUEST:', req.body);

  try {
    const { email, password } = req.body;
    console.log('📍 IP do cliente:', req.ip);

    if (!email || !password) {
      console.error('LOGIN ERROR: Email ou senha ausente');
      const responseData = { message: 'Email e senha são obrigatórios' };
      console.log('LOGIN RESPONSE:', responseData);
      return res.status(400).json(responseData);
    }

    const result = loginUser(email, password);
    const responseData = result.success
      ? { user: result.user, token: result.token }
      : { message: result.message };

    console.log('LOGIN RESPONSE:', responseData);

    if (result.success) {
      return res.status(200).json(responseData);
    }

    return res.status(401).json(responseData);
  } catch (error) {
    console.error('LOGIN ERROR:', error);
    return res.status(500).json({ message: 'Erro interno no login', error: error.message || String(error) });
  }
});

// Verificar token
app.post('/api/auth/verify-token', (req, res) => {
  const { token } = req.body;
  
  if (!token) {
    return res.status(400).json({ message: 'Token não fornecido' });
  }

  const result = verifyToken(token);
  
  if (result.success) {
    // Buscar dados completos do usuário
    const userResult = getUserById(result.decoded.id);
    if (userResult.success) {
      return res.status(200).json({ user: userResult.user });
    }
  }
  
  return res.status(401).json({ message: 'Token inválido' });
});

// ========== ROTAS DE PERFIL ==========

// Obter usuário por ID
app.get('/api/users/:id', (req, res) => {
  const result = getUserById(req.params.id);
  
  if (result.success) {
    return res.status(200).json(result.user);
  }
  
  return res.status(404).json({ message: result.message });
});

// Atualizar perfil
app.put('/api/users/:id', (req, res) => {
  const result = updateUserProfile(req.params.id, req.body);
  
  if (result.success) {
    return res.status(200).json(result.user);
  }
  
  return res.status(404).json({ message: result.message });
});

// Alias legacy route for profile update compatibility
app.put('/api/auth/profile/:id', (req, res) => {
  const result = updateUserProfile(req.params.id, req.body);
  
  if (result.success) {
    return res.status(200).json(result.user);
  }
  
  return res.status(404).json({ message: result.message });
});

// Listar todos os usuários públicos ou buscar pelo termo
app.get('/api/users', (req, res) => {
  const query = req.query.q?.toLowerCase()?.trim() || '';
  const excludeId = req.query.excludeId;
  let users = getPublicUsers();

  if (excludeId) {
    users = users.filter(user => user.id !== excludeId);
  }

  if (query) {
    users = users.filter(user => {
      return (
        user.name?.toLowerCase().includes(query) ||
        user.email?.toLowerCase().includes(query)
      );
    });
  }

  res.json(users);
});

// ========== ROTAS DE MENSAGENS ==========

// Criar / salvar mensagem
app.post('/api/messages', (req, res) => {
  try {
    const messagePayload = req.body;
    if (!messagePayload.senderId || !messagePayload.receiverId) {
      return res.status(400).json({ message: 'senderId e receiverId são obrigatórios' });
    }

    const createdMessage = db.addMessage({
      senderId: messagePayload.senderId,
      receiverId: messagePayload.receiverId,
      senderName: messagePayload.senderName || '',
      receiverName: messagePayload.receiverName || '',
      senderAvatar: messagePayload.senderAvatar || '',
      receiverAvatar: messagePayload.receiverAvatar || '',
      content: messagePayload.content || '',
      mediaUrl: messagePayload.mediaUrl || null,
      mediaType: messagePayload.mediaType || null,
      fileName: messagePayload.fileName || null,
      fileSize: messagePayload.fileSize || null,
      status: messagePayload.status || 'sent'
    });

    return res.status(201).json(createdMessage);
  } catch (error) {
    console.error('❌ Erro ao criar mensagem:', error);
    return res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Obter mensagens com cache e compressão
app.get('/api/messages', async (req, res) => {
  try {
    const limit = req.query.limit || 100;
    const cacheKey = `messages:${limit}`;

    // Verificar cache
    let messages = cacheService.get(cacheKey);
    
    if (!messages) {
      messages = db.getMessages(parseInt(limit));
      
      // Armazenar em cache por 5 minutos
      cacheService.set(cacheKey, messages, 5 * 60 * 1000);
      console.log('📥 Mensagens carregadas do banco de dados');
    } else {
      console.log('📤 Mensagens retornadas do cache');
    }

    // Comprimir resposta se for muita informação
    if (JSON.stringify(messages).length > 10000) {
      const compressed = await compressionService.compressWithDeflate(messages);
      return res.json({ 
        data: compressed, 
        compressed: true,
        cacheHit: !!cacheService.get(cacheKey) 
      });
    }

    res.json({ data: messages, compressed: false });
  } catch (error) {
    console.error('❌ Erro ao obter mensagens:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Obter conversa entre dois usuários
app.get('/api/conversations', (req, res) => {
  try {
    const { userId, contactId } = req.query;
    if (!userId || !contactId) {
      return res.status(400).json({ message: 'userId e contactId são obrigatórios' });
    }

    const messages = db.getMessages(200).filter((message) => {
      return (
        (message.senderId === userId && message.receiverId === contactId) ||
        (message.senderId === contactId && message.receiverId === userId)
      );
    });

    return res.json({ data: messages });
  } catch (error) {
    console.error('❌ Erro ao obter conversa:', error);
    return res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// ========== ROTAS DE CONTATOS ==========

// Criar contato
app.post('/api/users/:userId/contacts', (req, res) => {
  try {
    const contact = db.addContact(req.params.userId, req.body);
    
    // Invalidar cache de contatos
    cacheService.delete(`contacts:${req.params.userId}`);
    
    res.status(201).json(contact);
  } catch (error) {
    console.error('❌ Erro ao criar contato:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Obter contatos do usuário com cache
app.get('/api/users/:userId/contacts', (req, res) => {
  try {
    const cacheKey = `contacts:${req.params.userId}`;
    
    // Verificar cache
    let contacts = cacheService.get(cacheKey);
    
    if (!contacts) {
      contacts = db.getUserContacts(req.params.userId);
      
      // Armazenar em cache por 10 minutos
      cacheService.set(cacheKey, contacts, 10 * 60 * 1000);
      console.log(`📥 Contatos do usuário ${req.params.userId} carregados do banco`);
    } else {
      console.log(`📤 Contatos do usuário ${req.params.userId} retornados do cache`);
    }
    
    res.json(contacts);
  } catch (error) {
    console.error('❌ Erro ao obter contatos:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Deletar contato
app.delete('/api/users/:userId/contacts/:contactId', (req, res) => {
  try {
    db.deleteContact(req.params.userId, req.params.contactId);
    
    // Invalidar cache
    cacheService.delete(`contacts:${req.params.userId}`);
    
    res.json({ message: 'Contato deletado' });
  } catch (error) {
    console.error('❌ Erro ao deletar contato:', error);
    res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// Denunciar usuário (fraude / abuso)
app.post('/api/users/:id/report', (req, res) => {
  try {
    const targetUserId = req.params.id;
    const { reporterId, reason } = req.body;

    if (!reporterId) return res.status(400).json({ message: 'reporterId é obrigatório' });

    const report = db.addReport(targetUserId, reporterId, reason || 'fraude');
    console.log('📣 Novo relatório:', report);
    return res.status(201).json({ success: true, report });
  } catch (error) {
    console.error('❌ Erro ao criar relatório:', error);
    return res.status(500).json({ message: 'Erro interno do servidor' });
  }
});

// ========== ROTAS DE STORIES ==========

// Criar story/post
app.post('/api/stories', (req, res) => {
  const story = db.addStory(req.body);
  res.status(201).json(story);
});

// Obter stories
app.get('/api/stories', (req, res) => {
  const limit = req.query.limit || 50;
  const stories = db.getStories(parseInt(limit));
  res.json(stories);
});

// Deletar story
app.delete('/api/stories/:storyId', (req, res) => {
  const { userId } = req.body;
  const success = db.deleteStory(userId, req.params.storyId);
  
  if (success) {
    return res.json({ message: 'Story deletado' });
  }
  
  return res.status(404).json({ message: 'Story não encontrado' });
});

// Like em story
app.post('/api/stories/:storyId/like', (req, res) => {
  const story = db.likeStory(req.params.storyId);
  
  if (story) {
    return res.json(story);
  }
  
  return res.status(404).json({ message: 'Story não encontrado' });
});

// ========== ROTAS GERAIS ==========

app.get('/api/stats', (req, res) => {
  const stats = {
    status: 'Server running',
    cache: cacheService.getStats(),
    rateLimiter: {
      activeBlocks: rateLimiterService.blockList?.size || 0
    },
    timestamp: new Date().toISOString()
  };
  res.json(stats);
});

// Serve frontend fallback for SPA routes after API routes.
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ message: 'API route not found' });
  }

  return res.sendFile(path.join(clientDistPath, 'index.html'));
});

// ========== SERVIDOR ==========

const PORT = process.env.PORT || 3001;
const isServerless = process.env.VERCEL === '1' || process.env.NOW_REGION

if (!isServerless) {
  const httpServer = createServer(app);
  const socketOrigins = [
    process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
    'https://zeps.netlify.app',
    'https://zeps.onrender.com'
  ].filter(Boolean);

  const realtimeService = new RealtimeService(httpServer, socketOrigins);

  httpServer.listen(PORT, () => {
    console.log(`🚀 Servidor rodando na porta ${PORT}`);
    console.log(`🌐 Socket origin allow list: ${socketOrigins.join(', ')}`);
    console.log(`📁 Banco de dados: database.json`);
  });
}

export default app;

