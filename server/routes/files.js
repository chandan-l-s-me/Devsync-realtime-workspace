const express = require('express');
const { body, validationResult } = require('express-validator');
const File = require('../models/File');
const Project = require('../models/Project');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/files/project/:projectId
// @desc    Get all files for a specific project
// @access  Private
router.get('/project/:projectId', auth, async (req, res) => {
  try {
    const project = await Project.findById(req.params.projectId);
    
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // Check if user has access to this project
    const hasAccess = project.owner.toString() === req.userId.toString() ||
      project.collaborators.some(collab => collab.user.toString() === req.userId.toString());

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to view files in this project.'
      });
    }

    const files = await File.find({ project: req.params.projectId })
      .populate('lastModifiedBy', 'username email')
      .sort({ createdAt: 1 });

    res.json({
      success: true,
      data: {
        files: files.map(file => ({
          id: file._id,
          name: file.name,
          path: file.path,
          content: file.content,
          language: file.language,
          isFolder: file.isFolder,
          size: file.size,
          parentFolder: file.parentFolder,
          lastModified: file.lastModified,
          lastModifiedBy: file.lastModifiedBy ? {
            id: file.lastModifiedBy._id,
            username: file.lastModifiedBy.username,
            email: file.lastModifiedBy.email
          } : null,
          version: file.version,
          createdAt: file.createdAt
        }))
      }
    });

  } catch (error) {
    console.error('Get files error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching files'
    });
  }
});

// @route   GET /api/files/:id
// @desc    Get a specific file
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const file = await File.findById(req.params.id)
      .populate('project')
      .populate('lastModifiedBy', 'username email');

    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    // Check if user has access to this file's project
    const hasAccess = file.project.owner.toString() === req.userId.toString() ||
      file.project.collaborators.some(collab => collab.user.toString() === req.userId.toString());

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to view this file.'
      });
    }

    res.json({
      success: true,
      data: {
        file: {
          id: file._id,
          name: file.name,
          path: file.path,
          content: file.content,
          language: file.language,
          isFolder: file.isFolder,
          size: file.size,
          parentFolder: file.parentFolder,
          lastModified: file.lastModified,
          lastModifiedBy: file.lastModifiedBy ? {
            id: file.lastModifiedBy._id,
            username: file.lastModifiedBy.username,
            email: file.lastModifiedBy.email
          } : null,
          version: file.version,
          createdAt: file.createdAt
        }
      }
    });

  } catch (error) {
    console.error('Get file error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching file'
    });
  }
});

// @route   POST /api/files
// @desc    Create a new file
// @access  Private
router.post('/', [
  auth,
  body('name')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('File name must be between 1 and 100 characters'),
  body('path')
    .trim()
    .isLength({ min: 1 })
    .withMessage('File path is required'),
  body('project')
    .isMongoId()
    .withMessage('Valid project ID is required'),
  body('content')
    .optional()
    .isString(),
  body('isFolder')
    .optional()
    .isBoolean()
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { name, path, project, content = '', isFolder = false, parentFolder } = req.body;

    // Check if project exists and user has access
    const projectDoc = await Project.findById(project);
    if (!projectDoc) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    const hasAccess = projectDoc.owner.toString() === req.userId.toString() ||
      projectDoc.collaborators.some(collab => collab.user.toString() === req.userId.toString());

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to create files in this project.'
      });
    }

    // Check if file already exists at this path
    const existingFile = await File.findOne({ 
      project, 
      path: path.startsWith('/') ? path : `/${path}`,
      name 
    });

    if (existingFile) {
      return res.status(400).json({
        success: false,
        message: 'A file with this name already exists at this path'
      });
    }

    // Detect language from file extension
    const fileExtension = name.split('.').pop()?.toLowerCase();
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
    const language = languageMap[fileExtension] || 'text';

    // Create new file
    const file = new File({
      name,
      path: path.startsWith('/') ? path : `/${path}`,
      content: isFolder ? '' : content,
      language: isFolder ? 'text' : language,
      project,
      parentFolder: parentFolder || null,
      isFolder,
      lastModifiedBy: req.userId
    });

    await file.save();

    // Add file to project
    projectDoc.files.push(file._id);
    await projectDoc.save();

    res.status(201).json({
      success: true,
      message: isFolder ? 'Folder created successfully' : 'File created successfully',
      data: {
        file: {
          id: file._id,
          name: file.name,
          path: file.path,
          content: file.content,
          language: file.language,
          isFolder: file.isFolder,
          size: file.size,
          parentFolder: file.parentFolder,
          lastModified: file.lastModified,
          lastModifiedBy: {
            id: req.userId,
            username: req.user.username,
            email: req.user.email
          },
          version: file.version,
          createdAt: file.createdAt
        }
      }
    });

  } catch (error) {
    console.error('Create file error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating file'
    });
  }
});

// @route   PUT /api/files/:id
// @desc    Update a file
// @access  Private
router.put('/:id', [
  auth,
  body('content')
    .optional()
    .isString(),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('File name must be between 1 and 100 characters')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const file = await File.findById(req.params.id).populate('project');

    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    // Check if user has access to this file's project
    const hasAccess = file.project.owner.toString() === req.userId.toString() ||
      file.project.collaborators.some(collab => collab.user.toString() === req.userId.toString());

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to update this file.'
      });
    }

    // Update file
    const updateData = {};
    if (req.body.content !== undefined) updateData.content = req.body.content;
    if (req.body.name) updateData.name = req.body.name;
    updateData.lastModifiedBy = req.userId;

    const updatedFile = await File.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate('lastModifiedBy', 'username email');

    res.json({
      success: true,
      message: 'File updated successfully',
      data: {
        file: {
          id: updatedFile._id,
          name: updatedFile.name,
          path: updatedFile.path,
          content: updatedFile.content,
          language: updatedFile.language,
          isFolder: updatedFile.isFolder,
          size: updatedFile.size,
          parentFolder: updatedFile.parentFolder,
          lastModified: updatedFile.lastModified,
          lastModifiedBy: {
            id: updatedFile.lastModifiedBy._id,
            username: updatedFile.lastModifiedBy.username,
            email: updatedFile.lastModifiedBy.email
          },
          version: updatedFile.version,
          createdAt: updatedFile.createdAt
        }
      }
    });

  } catch (error) {
    console.error('Update file error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating file'
    });
  }
});

// @route   DELETE /api/files/:id
// @desc    Delete a file
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const file = await File.findById(req.params.id).populate('project');

    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    // Check if user has access to this file's project
    const hasAccess = file.project.owner.toString() === req.userId.toString() ||
      file.project.collaborators.some(collab => collab.user.toString() === req.userId.toString());

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to delete this file.'
      });
    }

    // If it's a folder, delete all files inside it
    if (file.isFolder) {
      const filesInFolder = await File.find({ parentFolder: file._id });
      for (const childFile of filesInFolder) {
        await File.findByIdAndDelete(childFile._id);
        // Remove from project's files array
        await Project.findByIdAndUpdate(
          file.project._id,
          { $pull: { files: childFile._id } }
        );
      }
    }

    // Delete the file
    await File.findByIdAndDelete(req.params.id);

    // Remove from project's files array
    await Project.findByIdAndUpdate(
      file.project._id,
      { $pull: { files: req.params.id } }
    );

    res.json({
      success: true,
      message: file.isFolder ? 'Folder deleted successfully' : 'File deleted successfully'
    });

  } catch (error) {
    console.error('Delete file error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting file'
    });
  }
});

module.exports = router;
