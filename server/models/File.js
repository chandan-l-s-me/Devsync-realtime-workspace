const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'File name is required'],
    trim: true,
    maxlength: [100, 'File name cannot exceed 100 characters']
  },
  path: {
    type: String,
    required: [true, 'File path is required'],
    trim: true
  },
  content: {
    type: String,
    default: ''
  },
  language: {
    type: String,
    enum: ['javascript', 'python', 'cpp', 'java', 'typescript', 'html', 'css', 'json', 'markdown', 'text'],
    default: 'text'
  },
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  parentFolder: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'File',
    default: null // null for root level files
  },
  isFolder: {
    type: Boolean,
    default: false
  },
  size: {
    type: Number,
    default: 0 // in bytes
  },
  lastModified: {
    type: Date,
    default: Date.now
  },
  lastModifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  version: {
    type: Number,
    default: 1
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Update lastModified and version on content change
fileSchema.pre('save', function(next) {
  if (this.isModified('content') && !this.isFolder) {
    this.lastModified = new Date();
    this.size = Buffer.byteLength(this.content, 'utf8');
    this.version += 1;
  }
  next();
});

// Get file extension from name
fileSchema.methods.getExtension = function() {
  const parts = this.name.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
};

// Determine language from extension
fileSchema.methods.detectLanguage = function() {
  const extension = this.getExtension();
  const languageMap = {
    'js': 'javascript',
    'ts': 'typescript',
    'py': 'python',
    'cpp': 'cpp',
    'c': 'cpp',
    'java': 'java',
    'html': 'html',
    'css': 'css',
    'json': 'json',
    'md': 'markdown',
    'txt': 'text'
  };
  
  this.language = languageMap[extension] || 'text';
  return this.language;
};

// Check if user can access this file
fileSchema.methods.canAccess = function(userId, project) {
  // Owner can always access
  if (project.owner.toString() === userId.toString()) {
    return true;
  }
  
  // Check if user is a collaborator
  const isCollaborator = project.collaborators.some(
    collab => collab.user.toString() === userId.toString()
  );
  
  return isCollaborator;
};

module.exports = mongoose.model('File', fileSchema);
