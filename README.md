# DevSync - Premium Realtime Development Workspace

<div align="center">
  <img src="client/src/img/logo.png" alt="DevSync Logo" width="120" height="120" style="border-radius: 12px;">
  
  **A modern, real-time collaborative code editor with multi-language support**
  
  [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
  [![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
  [![React](https://img.shields.io/badge/React-18+-blue.svg)](https://reactjs.org/)
  [![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-green.svg)](https://www.mongodb.com/)
</div>

---

## What is DevSync?

DevSync is a web-based code editor that I built to solve the problem of having a lightweight, collaborative development environment. Think of it as a simplified version of VS Code that runs in your browser, but with real-time collaboration features and multi-language support.

The idea came from wanting to code on any device without installing heavy IDEs, and being able to share my work instantly with teammates or students.

## Key Features

### Real-time Code Editor
- Built with Monaco Editor (same engine as VS Code)
- Syntax highlighting for multiple languages
- Auto-completion and IntelliSense
- Multiple themes and customization options

### Multi-language Support
Currently supports:
- **Python** - Full execution with input handling
- **JavaScript** - Runs directly in browser
- **C/C++** - Compiles and runs via Judge0 API
- **Java** - Compiles and runs via Judge0 API

### File Management
- Create, edit, and delete files/folders
- Drag-and-drop file organization
- Download individual files or entire projects as ZIP
- Search functionality to quickly find files

### Real-time Collaboration
- Socket.IO powered live updates
- See changes from other users instantly
- Perfect for pair programming or teaching

### User Authentication
- JWT-based secure authentication
- User registration and login
- Profile management
- Session persistence across browser refreshes

## Tech Stack

**Frontend:**
- React 18 with hooks
- Monaco Editor for code editing
- Tailwind CSS for styling
- Socket.IO for real-time features
- Axios for API calls

**Backend:**
- Node.js with Express
- MongoDB with Mongoose
- Socket.IO for real-time communication
- JWT for authentication
- bcryptjs for password hashing

**External Services:**
- Judge0 API for code execution
- MongoDB Atlas for database hosting

## Getting Started

### Prerequisites
Make sure you have:
- Node.js (version 18 or higher)
- A MongoDB Atlas account (or local MongoDB)
- Git installed

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/chandan-l-s-me/Devsync-realtime-workspace.git
   cd Devsync-realtime-workspace
   ```

2. **Install dependencies**
   ```bash
   # Install server dependencies
   npm install
   
   # Install client dependencies
   cd client
   npm install
   cd ..
   ```

3. **Set up environment variables**
   ```bash
   # Copy the example file
   cp env.example .env
   ```

   Then edit `.env` with your configuration:
   ```env
   MONGODB_URI=your_mongodb_connection_string
   JWT_SECRET=your_jwt_secret_key
   PORT=5000
   ```

4. **Start the application**
   ```bash
   # Start the server
   npm start
   
   # In another terminal, start the client
   cd client
   npm run dev
   ```

5. **Open your browser**
   Navigate to `http://localhost:5173` and start coding!

## How to Use

1. **Sign up** for a new account or log in
2. **Create a project** or join an existing one
3. **Add files** using the sidebar buttons
4. **Write your code** in the Monaco editor
5. **Run your code** with the Run button
6. **Share** your project with others for real-time collaboration

## Project Structure

```
devsync/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   │   ├── auth/      # Login/Register components
│   │   │   ├── common/    # Shared components
│   │   │   ├── editor/    # Code editor components
│   │   │   ├── layout/    # Header, Sidebar, etc.
│   │   │   └── pages/     # Main pages
│   │   ├── img/           # Images and assets
│   │   ├── lib/           # Utility functions
│   │   └── styles/        # CSS files
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/                # Node.js backend
│   ├── middleware/        # Express middleware
│   ├── models/           # MongoDB schemas
│   ├── routes/           # API endpoints
│   ├── server.js         # Main server file
│   └── package.json
├── .gitignore
└── README.md
```

## Configuration

### MongoDB
Set up your MongoDB connection:

```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/devsync
```

**Note:** Code execution (Python, C++, Java, JavaScript) works out of the box using the free Judge0 API - no additional setup required!

## Contributing

I'd love to see contributions! Here's how you can help:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/your-feature`)
3. Make your changes
4. Commit your changes (`git commit -m 'Add your feature'`)
5. Push to your branch (`git push origin feature/your-feature`)
6. Open a Pull Request

## Known Issues

- Judge0 API has rate limits on the free tier
- Large files might slow down the editor
- Requires modern browsers (Chrome, Firefox, Safari, Edge)

## Future Plans

I'm working on adding:
- Git integration for version control
- More programming languages
- Better debugging tools
- Mobile app version
- Plugin system for extensions

## License

This project is licensed under the MIT License - feel free to use it for your own projects!

## Support

If you run into any issues:
- Open an issue on GitHub
- Check the existing issues first
- Provide as much detail as possible about the problem

## Acknowledgments

Thanks to:
- Microsoft for Monaco Editor
- Judge0 team for the code execution API
- Socket.IO for real-time features
- The React and Node.js communities

---

<div align="center">
  <p>Built with ❤️ by Chandan</p>
  <p>⭐ Star this repo if you find it useful!</p>
</div>
