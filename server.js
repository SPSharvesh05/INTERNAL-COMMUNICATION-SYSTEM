const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { Server } = require('socket.io');
const http = require('http');
const path = require('path');
const { connectDB, sequelize } = require('./config/db');
const authRoutes = require('./routes/authRoutes');

dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const server = http.createServer(app);
const parseOrigins = (value) => {
  if (!value) return [];
  return value
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
};

const originEnv = process.env.CLIENT_URLS || process.env.CLIENT_URL || '';
const allowedOrigins = parseOrigins(originEnv);
const allowAllOrigins = allowedOrigins.length === 0 || allowedOrigins.includes('*');

const io = new Server(server, {
  cors: {
    origin: allowAllOrigins ? true : allowedOrigins,
    methods: ["GET", "POST", "DELETE", "PUT", "PATCH"]
  }
});

app.set('io', io);

app.use(cors({ origin: allowAllOrigins ? true : allowedOrigins }));
app.use(express.json());

// Models (ensure they are registered before sequelize.sync)
require('./models/User');
require('./models/Channel');
const Message = require('./models/Message');

// Routes
const chatRoutes = require('./routes/chatRoutes');
const uploadRoutes = require('./routes/uploadRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/upload', uploadRoutes);

const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '/uploads');
app.use('/uploads', express.static(uploadDir));

app.get('/', (req, res) => {
  res.send('API is running...');
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Socket.io connection
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join_room', (room) => {
    socket.join(room);
    console.log(`User ${socket.id} joined room: ${room}`);
  });

  socket.on('send_message', async (data) => {
    const { senderId, receiverId, channelId, content, senderName, attachment_url, type, encrypted } = data;

    // Save to DB and emit the persisted record (includes id + timestamp).
    let savedMessage;
    try {
      savedMessage = await Message.create({
        sender_id: senderId,
        receiver_id: receiverId || null,
        channel_id: channelId || null,
        content: content,
        attachment_url: attachment_url || null,
        type: type || 'text',
        encrypted: encrypted || false
      });
    } catch (err) {
      console.error('Error saving message:', err);
      return;
    }

    let room;
    if (channelId) {
      room = `channel-${channelId}`;
    } else {
      const u1 = Math.min(senderId, receiverId);
      const u2 = Math.max(senderId, receiverId);
      room = `dm-${u1}-${u2}`;
    }

    const payload = {
      id: savedMessage.id,
      sender_id: savedMessage.sender_id,
      receiver_id: savedMessage.receiver_id,
      channel_id: savedMessage.channel_id,
      senderId: savedMessage.sender_id,
      receiverId: savedMessage.receiver_id,
      channelId: savedMessage.channel_id,
      content: savedMessage.content,
      attachment_url: savedMessage.attachment_url,
      type: savedMessage.type,
      timestamp: savedMessage.timestamp,
      encrypted: savedMessage.encrypted,
      senderName: senderName
    };

    io.to(room).emit('receive_message', payload);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5000;

// Connect to DB, sync models, and start server
(async () => {
  await connectDB();
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
})();
