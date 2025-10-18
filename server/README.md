# Mini Replit - Real-time Collaborative Code Editor

A real-time collaborative code editor with compiler integration, built with Node.js, Express, MongoDB, Socket.IO, and React.

## 🚀 Day 1 - Backend & Auth Setup Complete!

### Features Implemented:
-  Node.js + Express server setup
-  MongoDB database with Mongoose
-  JWT Authentication (signup/login)
-  Database schemas: User, Project, File
-  Socket.IO server with room joining
-  RESTful API endpoints for projects and files
-  User authentication middleware
-  Project creation and management
-  File CRUD operations

### Tech Stack:
- **Backend**: Node.js, Express.js
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT (JSON Web Tokens)
- **Real-time**: Socket.IO
- **Validation**: Express-validator

## 📋 Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or MongoDB Atlas)
- npm or yarn

## 🛠️ Installation & Setup

1. **Clone and install dependencies:**
   ```bash
   npm install
   ```

2. **Environment Setup:**
   ```bash
   # Copy the example environment file
   cp env.example .env
   
   # Edit .env with your configuration
   # Required: MONGODB_URI, JWT_SECRET
   ```

3. **Environment Variables:**
   ```env
   MONGODB_URI=mongodb://localhost:27017/mini-replit
   JWT_SECRET=your-super-secret-jwt-key-here
   JWT_EXPIRE=7d
   PORT=5000
   NODE_ENV=development
   CLIENT_URL=http://localhost:3000
   ```

4. **Start the server:**
   ```bash
   # Development mode with auto-restart
   npm run dev
   
   # Production mode
   npm start
   ```

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (protected)
- `POST /api/auth/verify` - Verify JWT token

### Projects
- `GET /api/projects` - Get user's projects (protected)
- `GET /api/projects/:id` - Get specific project (protected)
- `POST /api/projects` - Create new project (protected)
- `PUT /api/projects/:id` - Update project (protected)
- `DELETE /api/projects/:id` - Delete project (protected)

### Files
- `GET /api/files/project/:projectId` - Get project files (protected)
- `GET /api/files/:id` - Get specific file (protected)
- `POST /api/files` - Create new file (protected)
- `PUT /api/files/:id` - Update file (protected)
- `DELETE /api/files/:id` - Delete file (protected)

## 🔌 Socket.IO Events

### Client → Server
- `join-project` - Join a project room
- `leave-project` - Leave a project room
- `file-change` - Broadcast file changes (Day 3)

### Server → Client
- `joined-project` - Confirmation of joining project
- `file-updated` - Real-time file updates (Day 3)

## 🧪 Testing the API

### 1. Register a new user:
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123"
  }'
```

### 2. Login:
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

### 3. Create a project (use token from login):
```bash
curl -X POST http://localhost:5000/api/projects \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "name": "My First Project",
    "description": "A test project",
    "language": "javascript"
  }'
```

### 4. Test Socket.IO connection:
```javascript
// In browser console or Node.js
const socket = io('http://localhost:5000');
socket.emit('join-project', 'PROJECT_ID');
socket.on('joined-project', (data) => console.log(data));
```

## 📁 Project Structure

```
mini-replit/
├── models/
│   ├── User.js          # User schema
│   ├── Project.js       # Project schema
│   └── File.js          # File schema
├── routes/
│   ├── auth.js          # Authentication routes
│   ├── projects.js      # Project management routes
│   └── files.js         # File management routes
├── middleware/
│   └── auth.js          # JWT authentication middleware
├── server.js            # Main server file
├── package.json         # Dependencies
├── env.example          # Environment variables template
└── README.md           # This file
```

## 🎯 Next Steps (Day 2)

- [ ] Setup React/Next.js frontend
- [ ] Integrate Monaco Editor
- [ ] Build file tree sidebar
- [ ] Connect frontend to backend API
- [ ] Implement file creation/editing UI

## 🔧 Development Notes

- The server runs on port 5000 by default
- MongoDB connection is established on startup
- Socket.IO server is ready for real-time features
- All API responses follow a consistent format with `success`, `message`, and `data` fields
- JWT tokens expire in 7 days by default
- File content is automatically saved to database on updates

## 🐛 Troubleshooting

1. **MongoDB Connection Error**: Ensure MongoDB is running locally or check your Atlas connection string
2. **JWT Secret Error**: Make sure JWT_SECRET is set in your .env file
3. **Port Already in Use**: Change PORT in .env file or kill the process using port 5000
4. **CORS Issues**: Update CLIENT_URL in .env to match your frontend URL

---

**Status**: Day 1 Complete ✅ | Ready for Day 2 Frontend Development
