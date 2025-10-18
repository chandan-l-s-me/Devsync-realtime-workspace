const express = require('express');
const { body, validationResult } = require('express-validator');
const Project = require('../models/Project');
const File = require('../models/File');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/projects
// @desc    Get all projects for the authenticated user
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const projects = await Project.find({
      $or: [
        { owner: req.userId },
        { 'collaborators.user': req.userId }
      ]
    })
    .populate('owner', 'username email')
    .populate('collaborators.user', 'username email')
    .populate('files')
    .sort({ updatedAt: -1 });

    res.json({
      success: true,
      data: {
        projects: projects.map(project => ({
          id: project._id,
          name: project.name,
          description: project.description,
          owner: {
            id: project.owner._id,
            username: project.owner.username,
            email: project.owner.email
          },
          collaborators: project.collaborators.map(collab => ({
            id: collab.user._id,
            username: collab.user.username,
            email: collab.user.email,
            role: collab.role,
            joinedAt: collab.joinedAt
          })),
          files: project.files,
          language: project.language,
          isPublic: project.isPublic,
          settings: project.settings,
          createdAt: project.createdAt,
          updatedAt: project.updatedAt
        }))
      }
    });

  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching projects'
    });
  }
});

// @route   GET /api/projects/:id
// @desc    Get a specific project
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('owner', 'username email')
      .populate('collaborators.user', 'username email')
      .populate('files');

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // Check if user has access to this project
    const hasAccess = project.owner._id.toString() === req.userId.toString() ||
      project.collaborators.some(collab => collab.user._id.toString() === req.userId.toString());

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to view this project.'
      });
    }

    res.json({
      success: true,
      data: {
        project: {
          id: project._id,
          name: project.name,
          description: project.description,
          owner: {
            id: project.owner._id,
            username: project.owner.username,
            email: project.owner.email
          },
          collaborators: project.collaborators.map(collab => ({
            id: collab.user._id,
            username: collab.user.username,
            email: collab.user.email,
            role: collab.role,
            joinedAt: collab.joinedAt
          })),
          files: project.files,
          language: project.language,
          isPublic: project.isPublic,
          settings: project.settings,
          createdAt: project.createdAt,
          updatedAt: project.updatedAt
        }
      }
    });

  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching project'
    });
  }
});

// @route   POST /api/projects
// @desc    Create a new project
// @access  Private
router.post('/', [
  auth,
  body('name')
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Project name must be between 1 and 50 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Description cannot exceed 200 characters'),
  body('language')
    .optional()
    .isIn(['javascript', 'python', 'cpp', 'java', 'typescript', 'html', 'css'])
    .withMessage('Invalid language specified')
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

    const { name, description, language = 'javascript' } = req.body;

    // Create new project
    const project = new Project({
      name,
      description,
      owner: req.userId,
      language,
      collaborators: [{
        user: req.userId,
        role: 'admin'
      }]
    });

    await project.save();

    // Create a default main file
    const mainFile = new File({
      name: `main.${language === 'javascript' ? 'js' : language === 'python' ? 'py' : language === 'cpp' ? 'cpp' : 'txt'}`,
      path: `/main.${language === 'javascript' ? 'js' : language === 'python' ? 'py' : language === 'cpp' ? 'cpp' : 'txt'}`,
      content: getDefaultContent(language),
      language: language,
      project: project._id,
      lastModifiedBy: req.userId
    });

    await mainFile.save();

    // Add file to project
    project.files.push(mainFile._id);
    await project.save();

    // Populate the project data
    await project.populate('owner', 'username email');
    await project.populate('files');

    res.status(201).json({
      success: true,
      message: 'Project created successfully',
      data: {
        project: {
          id: project._id,
          name: project.name,
          description: project.description,
          owner: {
            id: project.owner._id,
            username: project.owner.username,
            email: project.owner.email
          },
          files: project.files,
          language: project.language,
          isPublic: project.isPublic,
          settings: project.settings,
          createdAt: project.createdAt,
          updatedAt: project.updatedAt
        }
      }
    });

  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating project'
    });
  }
});

// @route   PUT /api/projects/:id
// @desc    Update a project
// @access  Private
router.put('/:id', [
  auth,
  body('name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Project name must be between 1 and 50 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Description cannot exceed 200 characters'),
  body('language')
    .optional()
    .isIn(['javascript', 'python', 'cpp', 'java', 'typescript', 'html', 'css'])
    .withMessage('Invalid language specified')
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

    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // Check if user is owner or admin
    const isOwner = project.owner.toString() === req.userId.toString();
    const isAdmin = project.collaborators.some(
      collab => collab.user.toString() === req.userId.toString() && collab.role === 'admin'
    );

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to update this project.'
      });
    }

    // Update project
    const updateData = {};
    if (req.body.name) updateData.name = req.body.name;
    if (req.body.description !== undefined) updateData.description = req.body.description;
    if (req.body.language) updateData.language = req.body.language;
    if (req.body.isPublic !== undefined) updateData.isPublic = req.body.isPublic;

    const updatedProject = await Project.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    )
    .populate('owner', 'username email')
    .populate('collaborators.user', 'username email')
    .populate('files');

    res.json({
      success: true,
      message: 'Project updated successfully',
      data: {
        project: {
          id: updatedProject._id,
          name: updatedProject.name,
          description: updatedProject.description,
          owner: {
            id: updatedProject.owner._id,
            username: updatedProject.owner.username,
            email: updatedProject.owner.email
          },
          collaborators: updatedProject.collaborators.map(collab => ({
            id: collab.user._id,
            username: collab.user.username,
            email: collab.user.email,
            role: collab.role,
            joinedAt: collab.joinedAt
          })),
          files: updatedProject.files,
          language: updatedProject.language,
          isPublic: updatedProject.isPublic,
          settings: updatedProject.settings,
          createdAt: updatedProject.createdAt,
          updatedAt: updatedProject.updatedAt
        }
      }
    });

  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating project'
    });
  }
});

// @route   DELETE /api/projects/:id
// @desc    Delete a project
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // Check if user is owner
    if (project.owner.toString() !== req.userId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only the project owner can delete this project.'
      });
    }

    // Delete all files in the project
    await File.deleteMany({ project: project._id });

    // Delete the project
    await Project.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Project deleted successfully'
    });

  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting project'
    });
  }
});

// Helper function to get default content based on language
function getDefaultContent(language) {
  const defaultContents = {
    javascript: `// Welcome to your JavaScript project!
console.log('Hello, World!');

// Start coding here...
`,
    python: `# Welcome to your Python project!
print("Hello, World!")

# Start coding here...
`,
    cpp: `#include <iostream>
using namespace std;

int main() {
    cout << "Hello, World!" << endl;
    return 0;
}
`,
    java: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
    }
}
`,
    typescript: `// Welcome to your TypeScript project!
console.log('Hello, World!');

// Start coding here...
`,
    html: `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>My Project</title>
</head>
<body>
    <h1>Hello, World!</h1>
    <p>Start coding here...</p>
</body>
</html>`,
    css: `/* Welcome to your CSS project! */
body {
    font-family: Arial, sans-serif;
    margin: 0;
    padding: 20px;
    background-color: #f0f0f0;
}

h1 {
    color: #333;
    text-align: center;
}`
  };

  return defaultContents[language] || '// Start coding here...';
}

module.exports = router;
