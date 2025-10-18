#  DevSync - Premium Realtime Development Workspace

<div align="center">
  <img src="client/src/img/logo.png" alt="DevSync Logo" width="120" height="120" style="border-radius: 12px;">
  
  **A modern, real-time collaborative code editor with multi-language support**
  
  [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
  [![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
  [![React](https://img.shields.io/badge/React-18+-blue.svg)](https://reactjs.org/)
  [![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-green.svg)](https://www.mongodb.com/)
</div>

---

## ✨ Key Features

### 🎯 **Core Functionality**
- **Real-time Code Editor** - Monaco Editor integration with syntax highlighting
- **Multi-language Support** - Python, JavaScript, C, C++, Java with live execution
- **File Management** - Create, edit, delete files and folders with drag-and-drop
- **Project Organization** - Multiple projects with hierarchical file structure
- **Real-time Collaboration** - Socket.IO powered live updates across browsers

### 🔧 **Advanced Features**
- **Code Execution** - Run code directly in the browser with Judge0 API integration
- **Interactive Input** - Handle user input for all supported languages
- **Error Handling** - Comprehensive compilation and runtime error display
- **Download System** - Download individual files, folders (as ZIP), or entire projects
- **State Persistence** - Remember your work across browser sessions

### 🎨 **User Experience**
- **Modern UI** - Dark theme with premium gradient design
- **Responsive Design** - Works seamlessly on desktop and mobile
- **Draggable Panels** - Resizable editor and output windows
- **Collapsible Sidebar** - Customizable file explorer with drag-to-resize
- **Profile Management** - User authentication with profile dropdown

### 🔐 **Security & Authentication**
- **JWT Authentication** - Secure token-based authentication
- **User Registration** - Complete signup/login system
- **Protected Routes** - Secure access to authenticated features
- **Session Management** - Persistent login sessions

---

## 🛠️ Technology Stack

### **Frontend**
- **React 18** - Modern React with hooks and functional components
- **React Router DOM** - Client-side routing
- **Monaco Editor** - VS Code-like code editor
- **Tailwind CSS** - Utility-first CSS framework
- **Socket.IO Client** - Real-time communication
- **Axios** - HTTP client for API calls
- **JSZip** - Client-side ZIP file creation

### **Backend**
- **Node.js** - JavaScript runtime
- **Express.js** - Web application framework
- **MongoDB** - NoSQL database
- **Mongoose** - MongoDB object modeling
- **Socket.IO** - Real-time bidirectional communication
- **JWT** - JSON Web Token authentication
- **bcryptjs** - Password hashing

### **External Services**
- **Judge0 API** - Code execution service for multiple languages
- **MongoDB Atlas** - Cloud database hosting

---

## 🚀 Quick Start

### Prerequisites
- Node.js (v18 or higher)
- MongoDB Atlas account (or local MongoDB)
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/devsync.git
   cd devsync
   ```

2. **Install dependencies**
   ```bash
   # Install root dependencies
   npm install
   
   # Install client dependencies
   cd client
   npm install
   cd ..
   ```

3. **Environment Setup**
   ```bash
   # Copy environment template
   cp env.example .env
   
   # Edit .env with your configuration
   nano .env
   ```

4. **Configure Environment Variables**
   ```env
   MONGODB_URI=your_mongodb_connection_string
   JWT_SECRET=your_jwt_secret_key
   PORT=5000
   ```

5. **Start the application**
   ```bash
   # Start the server
   npm start
   
   # In another terminal, start the client
   cd client
   npm run dev
   ```

6. **Access the application**
   - Open your browser and navigate to `http://localhost:5173`
   - Register a new account or login to start coding!

---

## 📁 Project Structure

```
devsync/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   │   ├── auth/      # Authentication components
│   │   │   ├── common/    # Shared components
│   │   │   ├── editor/    # Code editor components
│   │   │   ├── layout/    # Layout components
│   │   │   └── pages/     # Page components
│   │   ├── lib/           # Utility libraries
│   │   └── styles/        # CSS styles
│   └── package.json
├── middleware/            # Express middleware
├── models/               # MongoDB models
├── routes/               # API routes
├── server.js             # Main server file
└── README.md
```

---

## 🎮 Usage Guide

### **Getting Started**
1. **Create Account** - Register with email and password
2. **Create Project** - Start a new project or join existing one
3. **Add Files** - Create files and folders using the sidebar
4. **Write Code** - Use the Monaco editor with full IDE features
5. **Run Code** - Execute code with the "Run" button
6. **Share** - Real-time collaboration with other users

### **Supported Languages**
- **Python** - Full execution with input support
- **JavaScript** - Browser execution with console output
- **C/C++** - Compilation and execution via Judge0
- **Java** - Compilation and execution via Judge0

### **File Operations**
- **Create** - New files and folders
- **Edit** - Real-time code editing
- **Delete** - Remove files and folders
- **Download** - Individual files or entire projects as ZIP
- **Search** - Find files quickly in the sidebar

---

## 🔧 Configuration

### **Judge0 API Setup**
For C/C++/Java execution, configure Judge0 API:
```javascript
// In your environment variables
JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com
JUDGE0_API_KEY=your_rapidapi_key
```

### **MongoDB Configuration**
```javascript
// Connection string format
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/devsync
```

---

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. **Fork the repository**
2. **Create a feature branch** (`git checkout -b feature/amazing-feature`)
3. **Commit your changes** (`git commit -m 'Add amazing feature'`)
4. **Push to the branch** (`git push origin feature/amazing-feature`)
5. **Open a Pull Request**

### **Development Guidelines**
- Follow the existing code style
- Add tests for new features
- Update documentation as needed
- Ensure all tests pass before submitting

---

## 📸 Screenshots

<div align="center">
  <img src="screenshots/dashboard.png" alt="Dashboard" width="800">
  <p><em>Main Dashboard with Code Editor</em></p>
  
  <img src="screenshots/sidebar.png" alt="File Explorer" width="400">
  <p><em>Collapsible File Explorer</em></p>
  
  <img src="screenshots/execution.png" alt="Code Execution" width="800">
  <p><em>Code Execution with Output</em></p>
</div>

---

## 🐛 Known Issues

- **Judge0 API Limits** - Free tier has execution limits
- **File Size** - Large files may impact performance
- **Browser Compatibility** - Requires modern browsers with ES6+ support

---

## 🔮 Roadmap

### **Upcoming Features**
- [ ] **Real-time Collaboration** - Multiple users editing simultaneously
- [ ] **Version Control** - Git integration with commit history
- [ ] **Plugin System** - Extensible architecture for custom features
- [ ] **Code Templates** - Pre-built templates for common projects
- [ ] **Deployment** - One-click deployment to cloud platforms
- [ ] **Mobile App** - React Native mobile application

### **Planned Improvements**
- [ ] **Performance Optimization** - Faster file operations
- [ ] **Enhanced UI** - More customization options
- [ ] **Advanced Debugging** - Step-through debugging support
- [ ] **Code Analysis** - Static analysis and linting integration

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 👥 Team

- **Developer** - [Your Name](https://github.com/yourusername)
- **Contributors** - See [CONTRIBUTORS.md](CONTRIBUTORS.md)

---

## 🙏 Acknowledgments

- **Monaco Editor** - Microsoft's VS Code editor
- **Judge0 API** - Code execution service
- **Socket.IO** - Real-time communication
- **Tailwind CSS** - Utility-first CSS framework
- **React Community** - Amazing React ecosystem

---

## 📞 Support

- **Issues** - [GitHub Issues](https://github.com/yourusername/devsync/issues)
- **Discussions** - [GitHub Discussions](https://github.com/yourusername/devsync/discussions)
- **Email** - support@devsync.com

---

<div align="center">
  <p>Made with ❤️ by the DevSync Team</p>
  <p>⭐ Star this repository if you found it helpful!</p>
</div>
