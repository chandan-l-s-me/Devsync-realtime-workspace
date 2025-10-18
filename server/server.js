const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());

// Socket.IO setup
const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
});

// Database connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/mini-replit', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('✅ MongoDB connected successfully'))
.catch(err => console.error('❌ MongoDB connection error:', err));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/projects', require('./routes/projects'));
const filesRouter = require('./routes/files')

// Store latest file list per project in memory (for demo; use DB for production)
const filesByProject = {}

// Patch the router to emit file-created after POST
const filesPatchedRouter = express.Router()

filesPatchedRouter.use((req, res, next) => {
  if (req.method === 'POST') {
    const originalJson = res.json.bind(res)
    res.json = function (body) {
      if (body?.data?.file) {
        const file = body.data.file
        io.to(file.project).emit('file-created', { file })
        // Track files by project for new joiners
        if (!filesByProject[file.project]) filesByProject[file.project] = []
        if (!filesByProject[file.project].some(f => f.id === file.id)) {
          filesByProject[file.project].push(file)
        }
      }
      return originalJson(body)
    }
  }
  next()
})
filesPatchedRouter.use(filesRouter)
app.use('/api/files', filesPatchedRouter)

// Basic route
app.get('/', (req, res) => {
  res.json({ 
    message: 'Mini Replit Backend API', 
    status: 'running',
    version: '1.0.0'
  });
});

// Store latest code per file in memory (for demo; use DB for production)
const latestCodeByFile = {}

io.on('connection', (socket) => {
  console.log('👤 User connected:', socket.id);

  // Join project room
  socket.on('join-project', (projectId) => {
    socket.join(projectId);
    console.log(`👤 User ${socket.id} joined project ${projectId}`);
    socket.emit('joined-project', { projectId, message: 'Successfully joined project' });
    // Send current file list to the new joiner
    if (filesByProject[projectId]) {
      socket.emit('project-files', { projectId, files: filesByProject[projectId] })
    }
  });

  // Leave project room
  socket.on('leave-project', (projectId) => {
    socket.leave(projectId);
    console.log(`👤 User ${socket.id} left project ${projectId}`);
  });

  // Join file room (optional, for file-level collaboration)
  socket.on('join-file', (fileId) => {
    socket.join(fileId)
    socket.emit('joined-file', { fileId, message: 'Successfully joined file' })
  });

  // Leave file room (optional)
  socket.on('leave-file', (fileId) => {
    socket.leave(fileId)
  });

  // Handle file changes (for Day 3)
  socket.on('file-change', (data) => {
    if (data.fileId) {
      latestCodeByFile[data.fileId] = data.code // Save latest code
      socket.to(data.fileId).emit('file-updated', data)
    } else if (data.projectId) {
      socket.to(data.projectId).emit('file-updated', data);
    }
  });

  // Respond to request-latest with the latest code for the file
  socket.on('request-latest', ({ fileId }) => {
    if (fileId && latestCodeByFile[fileId] !== undefined) {
      socket.emit('latest-code', { fileId, code: latestCodeByFile[fileId] })
    }
  });

  socket.on('disconnect', () => {
    console.log('👤 User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 Socket.IO server ready for connections`);
  console.log(`📡 Socket.IO server ready for connections`);
});
  


