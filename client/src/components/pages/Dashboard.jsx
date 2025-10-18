import { useEffect, useState, useRef, useCallback } from 'react'
import Header from '@/components/layout/Header'
import Sidebar from '@/components/layout/Sidebar'
import EditorPane from '@/components/editor/EditorPane'
import { api } from '@/lib/api'
import Modal from '@/components/common/Modal'
import Toast from '@/components/common/Toast'
import axios from 'axios'
import { io } from 'socket.io-client'
import JSZip from 'jszip'

// NOTE: Judge0 free API has been experiencing issues with 400 errors
// For production use, consider:
// 1. Setting up a local compiler service
// 2. Using a paid Judge0 API key  
// 3. Implementing a custom code execution service

// Helper to map language to Judge0 language_id (updated for current Judge0 API)
const languageToJudge0 = {
  'python': 71,   // Python 3.8.1
  'c': 50,        // C (GCC 9.2.0)
  'cpp': 54,      // C++ (GCC 9.2.0)
  'java': 62,     // Java (OpenJDK 13.0.1)
  'javascript': 63, // Node.js (12.14.0)
  'typescript': 74  // TypeScript (3.7.4)
  // Add more as needed
}


export default function Dashboard() {
  const [files, setFiles] = useState([])
  const [activeFile, setActiveFile] = useState(null)
  const [activeFolderId, setActiveFolderId] = useState(null)
  const [code, setCode] = useState('')
  const [language, setLanguage] = useState('javascript')
  const [output, setOutput] = useState('')
  const [toast, setToast] = useState({ message: '', type: 'success' })
  const [showCreate, setShowCreate] = useState(false)
  const [createType, setCreateType] = useState('file')
  const [createName, setCreateName] = useState('')
  const [createError, setCreateError] = useState('')
  const [createLoading, setCreateLoading] = useState(false)
  const [projectId, setProjectId] = useState(null)
  const [projects, setProjects] = useState([])
  const [showProjectModal, setShowProjectModal] = useState(false)
  const [newProjectName, setNewProjectName] = useState('')
  const [creatingProject, setCreatingProject] = useState(false)
  const [socketConnected, setSocketConnected] = useState(false)
  const [waitingForInput, setWaitingForInput] = useState(false)
  const [inputPrompt, setInputPrompt] = useState('')
  const [inputValue, setInputValue] = useState('')
  const [inputQueue, setInputQueue] = useState([])
  const [sidebarWidth, setSidebarWidth] = useState(288) // Default width (w-72 = 288px)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const socketRef = useRef(null)
  const prevFileIdRef = useRef(null)
  // Track previous projectId to leave room
  const prevProjectIdRef = useRef(null)
  const isDraggingRef = useRef(false)

  // Load saved state from localStorage on component mount
  useEffect(() => {
    const savedProjectId = localStorage.getItem('currentProjectId')
    const savedFileId = localStorage.getItem('currentFileId')
    const savedCode = localStorage.getItem('currentCode')
    const savedLanguage = localStorage.getItem('currentLanguage')
    
    if (savedProjectId) {
      setProjectId(savedProjectId)
    }
    if (savedFileId && savedCode) {
      setCode(savedCode)
      setLanguage(savedLanguage || 'javascript')
    }
  }, [])

  // Save current state to localStorage whenever it changes
  useEffect(() => {
    if (projectId) {
      localStorage.setItem('currentProjectId', projectId)
    }
  }, [projectId])

  useEffect(() => {
    if (activeFile?.id && code) {
      localStorage.setItem('currentFileId', activeFile.id)
      localStorage.setItem('currentCode', code)
      localStorage.setItem('currentLanguage', language)
    }
  }, [activeFile?.id, code, language])

  useEffect(() => {
    // Load user's first project and files (demo behavior)
    const load = async () => {
      try {
        console.log('Loading projects and files...')
        const projectsRes = await api.get('/projects')
        const listProjects = projectsRes.data?.data?.projects || []
        setProjects(listProjects)
        console.log('Projects loaded:', listProjects.length)
        
        const first = listProjects[0]
        if (!first) {
          console.log('No projects found')
          return
        }
        
        // Use saved project ID if available, otherwise use first project
        const savedProjectId = localStorage.getItem('currentProjectId')
        const projectToLoad = savedProjectId ? 
          listProjects.find(p => p.id === savedProjectId) || first : 
          first
        
        console.log('Setting projectId to:', projectToLoad.id)
        setProjectId(projectToLoad.id)
        
        const filesRes = await api.get(`/files/project/${projectToLoad.id}`)
        const list = filesRes.data?.data?.files || []
        setFiles(list)
        console.log('Files loaded:', list.length)
        
        // Try to restore saved file, otherwise use first file
        const savedFileId = localStorage.getItem('currentFileId')
        let fileToLoad = null
        
        if (savedFileId) {
          // Look for the saved file in the current project
          fileToLoad = list.find(f => f.id === savedFileId && !f.isFolder)
          console.log('Looking for saved file:', savedFileId, 'Found:', !!fileToLoad)
        }
        
        // If saved file not found or doesn't exist, use first file
        if (!fileToLoad) {
          fileToLoad = list.find(f => !f.isFolder)
          console.log('Using first file instead:', fileToLoad?.name)
        }
        
        if (fileToLoad) {
          setActiveFile(fileToLoad)
          // Only set code/language if not already loaded from localStorage
          const savedCode = localStorage.getItem('currentCode')
          if (!savedCode) {
            setCode(fileToLoad.content || '')
            setLanguage(fileToLoad.language || 'javascript')
          }
        } else {
          const firstFolder = list.find(f => f.isFolder)
          setActiveFolderId(firstFolder?.id || null)
        }
      } catch (e) {
        console.error('Error loading projects/files:', e)
      }
    }
    load()
  }, [])

  // Ctrl+S to save
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        handleSave()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeFile, code])

  // Connect to Socket.IO server once
  useEffect(() => {
    socketRef.current = io('http://localhost:5000') // adjust port if needed
    
    socketRef.current.on('connect', () => {
      console.log('Socket.IO connected:', socketRef.current.id)
      setSocketConnected(true)
    })
    
    socketRef.current.on('disconnect', () => {
      console.log('Socket.IO disconnected')
      setSocketConnected(false)
    })
    
    return () => {
      if (socketRef.current) socketRef.current.disconnect()
    }
  }, [])

  // Join/leave file room on activeFile change
  useEffect(() => {
    if (!socketRef.current) return
    if (prevFileIdRef.current && prevFileIdRef.current !== activeFile?.id) {
      socketRef.current.emit('leave-file', prevFileIdRef.current)
    }
    if (activeFile?.id) {
      socketRef.current.emit('join-file', activeFile.id)
      prevFileIdRef.current = activeFile.id

      // Request the latest code for this file
      socketRef.current.emit('request-latest', { fileId: activeFile.id })
    }

    // Listen for file-updated events
    const handleFileUpdated = (data) => {
      if (data.fileId === activeFile?.id && data.code !== code) {
        setCode(data.code)
      }
    }
    socketRef.current.on('file-updated', handleFileUpdated)

    // Listen for latest-code event
    const handleLatestCode = (data) => {
      if (data.fileId === activeFile?.id && data.code !== code) {
        setCode(data.code)
      }
    }
    socketRef.current.on('latest-code', handleLatestCode)

    return () => {
      if (socketRef.current) {
        socketRef.current.off('file-updated', handleFileUpdated)
        socketRef.current.off('latest-code', handleLatestCode)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFile])

  // Emit file-change on code change
  const handleCodeChange = (newCode) => {
    setCode(newCode)
    if (socketRef.current && activeFile?.id) {
      socketRef.current.emit('file-change', {
        fileId: activeFile.id,
        code: newCode,
      })
    }
  }

  const handleSave = async () => {
    if (!activeFile) return
    try {
      await api.put(`/files/${activeFile.id}`, { content: code })
      // refresh list to update version/modified
      if (projectId) {
        const filesRes = await api.get(`/files/project/${projectId}`)
        const list = filesRes.data?.data?.files || []
        setFiles(list)
      }
      setToast({ message: 'Saved successfully', type: 'success' })
      setTimeout(() => setToast({ message: '', type: 'success' }), 1500)
    } catch (e) {
      setToast({ message: e?.response?.data?.message || 'Save failed', type: 'error' })
      setTimeout(() => setToast({ message: '', type: 'success' }), 2000)
    }
  }

  // Download individual file
  const downloadFile = async (file) => {
    try {
      const blob = new Blob([file.content || ''], { type: 'text/plain' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = file.name
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      
      setToast({ message: `Downloaded ${file.name}`, type: 'success' })
      setTimeout(() => setToast({ message: '', type: 'success' }), 1500)
    } catch (error) {
      console.error('Download error:', error)
      setToast({ message: 'Download failed', type: 'error' })
      setTimeout(() => setToast({ message: '', type: 'success' }), 2000)
    }
  }

  // Download folder as zip
  const downloadFolder = async (folder) => {
    try {
      setToast({ message: 'Creating zip file...', type: 'success' })
      
      const zip = new JSZip()
      
      // Get all files in the folder recursively
      const addFilesToZip = (files, parentPath = '') => {
        files.forEach(file => {
          if (file.parentFolder === folder.id) {
            const filePath = parentPath ? `${parentPath}/${file.name}` : file.name
            
            if (file.isFolder) {
              // Recursively add files from subfolders
              const subFiles = files.filter(f => f.parentFolder === file.id)
              addFilesToZip(subFiles, filePath)
            } else {
              // Add file to zip
              zip.file(filePath, file.content || '')
            }
          }
        })
      }
      
      addFilesToZip(files)
      
      // Generate zip file
      const zipBlob = await zip.generateAsync({ type: 'blob' })
      
      // Download zip file
      const url = window.URL.createObjectURL(zipBlob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${folder.name}.zip`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      
      setToast({ message: `Downloaded ${folder.name}.zip`, type: 'success' })
      setTimeout(() => setToast({ message: '', type: 'success' }), 1500)
    } catch (error) {
      console.error('Zip download error:', error)
      setToast({ message: 'Zip download failed', type: 'error' })
      setTimeout(() => setToast({ message: '', type: 'success' }), 2000)
    }
  }

  // Download entire project as zip
  const downloadProject = async () => {
    try {
      if (!projectId) {
        setToast({ message: 'No project selected', type: 'error' })
        return
      }
      
      setToast({ message: 'Creating project zip...', type: 'success' })
      
      const zip = new JSZip()
      
      // Add all files to zip
      files.forEach(file => {
        if (!file.isFolder) {
          zip.file(file.name, file.content || '')
        }
      })
      
      // Generate zip file
      const zipBlob = await zip.generateAsync({ type: 'blob' })
      
      // Get project name
      const project = projects.find(p => p.id === projectId)
      const projectName = project ? project.name : 'project'
      
      // Download zip file
      const url = window.URL.createObjectURL(zipBlob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${projectName}.zip`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      
      setToast({ message: `Downloaded ${projectName}.zip`, type: 'success' })
      setTimeout(() => setToast({ message: '', type: 'success' }), 1500)
    } catch (error) {
      console.error('Project download error:', error)
      setToast({ message: 'Project download failed', type: 'error' })
      setTimeout(() => setToast({ message: '', type: 'success' }), 2000)
    }
  }

  // Clear saved state (useful when creating new files)
  const clearSavedState = () => {
    localStorage.removeItem('currentFileId')
    localStorage.removeItem('currentCode')
    localStorage.removeItem('currentLanguage')
  }

  const toggleSidebar = () => {
    setSidebarCollapsed(prev => !prev)
  }

  const handleSidebarMouseDown = (e) => {
    e.preventDefault()
    isDraggingRef.current = true
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
  }

  const handleSidebarMouseMove = useCallback((e) => {
    if (!isDraggingRef.current) return
    
    const newWidth = e.clientX
    const minWidth = 200
    const maxWidth = 500
    
    if (newWidth >= minWidth && newWidth <= maxWidth) {
      setSidebarWidth(newWidth)
    }
  }, [])

  const handleSidebarMouseUp = useCallback(() => {
    isDraggingRef.current = false
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
  }, [])

  useEffect(() => {
    document.addEventListener('mousemove', handleSidebarMouseMove)
    document.addEventListener('mouseup', handleSidebarMouseUp)
    
    return () => {
      document.removeEventListener('mousemove', handleSidebarMouseMove)
      document.removeEventListener('mouseup', handleSidebarMouseUp)
    }
  }, [handleSidebarMouseMove, handleSidebarMouseUp])

  const handleInputChange = (value) => {
    console.log('Input value changed:', value)
    setInputValue(value)
  }

  // Universal input detection for all languages
  const detectInputCalls = (code, language) => {
    const inputPatterns = {
      python: /input\s*\(\s*["']([^"']*)["']?\s*\)/g,
      javascript: /prompt\s*\(\s*["']([^"']*)["']?\s*\)/g,
      c: /scanf\s*\(\s*["']([^"']*)["']?\s*,\s*&[a-zA-Z_][a-zA-Z0-9_]*\s*\)/g,
      cpp: /cin\s*>>\s*[a-zA-Z_][a-zA-Z0-9_]*/g,
      java: /scanner\.nextLine\(\)/g
    }
    
    const pattern = inputPatterns[language]
    if (!pattern) return []
    
    return [...code.matchAll(pattern)]
  }

  const getInputPrompt = (match, language) => {
    switch (language) {
      case 'python':
        return match[1] || 'Enter input:'
      case 'javascript':
        return match[1] || 'Enter input:'
      case 'c':
        return match[1] || 'Enter input:'
      case 'cpp':
        return 'Enter input:'
      case 'java':
        return 'Enter input:'
      default:
        return 'Enter input:'
    }
  }

  const replaceInputWithValue = (code, userInput, language) => {
    switch (language) {
      case 'python':
        return code.replace(/input\s*\(\s*["']([^"']*)["']?\s*\)/g, `"${userInput}"`)
      case 'javascript':
        return code.replace(/prompt\s*\(\s*["']([^"']*)["']?\s*\)/g, `"${userInput}"`)
      case 'c':
        // For C, we need to replace scanf with direct assignment
        // This is complex, so we'll handle it in the execution
        return code
      case 'cpp':
        // For C++, replace cin >> variable with direct assignment
        // Handle different data types intelligently
        return code.replace(/cin\s*>>\s*([a-zA-Z_][a-zA-Z0-9_]*)/g, (match, varName) => {
          // Check if the variable is declared as int, float, double, etc.
          const lines = code.split('\n')
          let varType = 'string' // default
          
          for (const line of lines) {
            // Look for variable declaration
            const declarationMatch = line.match(/(int|float|double|char|bool)\s+(\w+)/)
            if (declarationMatch && declarationMatch[2] === varName) {
              varType = declarationMatch[1]
              break
            }
          }
          
          console.log(`C++ Input replacement: ${varName} detected as ${varType}, input: "${userInput}"`)
          
          // Convert input based on variable type
          switch (varType) {
            case 'int':
              const intValue = isNaN(parseInt(userInput)) ? '0' : parseInt(userInput)
              console.log(`Converting to int: ${intValue}`)
              return `${varName} = ${intValue}`
            case 'float':
            case 'double':
              const floatValue = isNaN(parseFloat(userInput)) ? '0.0' : parseFloat(userInput)
              console.log(`Converting to float/double: ${floatValue}`)
              return `${varName} = ${floatValue}`
            case 'char':
              const charValue = userInput.charAt(0) || ' '
              console.log(`Converting to char: '${charValue}'`)
              return `${varName} = '${charValue}'`
            case 'bool':
              const boolValue = userInput.toLowerCase() === 'true' || userInput === '1'
              console.log(`Converting to bool: ${boolValue}`)
              return `${varName} = ${boolValue}`
            default:
              console.log(`Converting to string: "${userInput}"`)
              return `${varName} = "${userInput}"`
          }
        })
      case 'java':
        // For Java, replace scanner.nextLine() with direct assignment
        return code.replace(/scanner\.nextLine\(\)/g, `"${userInput}"`)
      default:
        return code
    }
  }

  const handleInputSubmit = () => {
    console.log('handleInputSubmit called')
    console.log('waitingForInput:', waitingForInput)
    console.log('inputValue:', inputValue)
    
    if (waitingForInput && inputValue.trim() !== '') {
      const userInput = inputValue.trim()
      console.log('Processing input:', userInput)
      
      // Clear output first
      setOutput('Processing input...')
      
      // Update states immediately
      setInputValue('')
      setWaitingForInput(false)
      setInputPrompt('')
      
      // Continue execution with the input directly
      continueExecutionWithInput(userInput)
    } else {
      console.log('Input submission skipped - conditions not met')
    }
  }

  const continueExecutionWithInput = async (userInput) => {
    console.log('=== continueExecutionWithInput START ===')
    console.log('userInput:', userInput, 'language:', language)
    
    try {
      setOutput('Processing input...')
      
      // Replace input calls with the actual input
      let modifiedCode = replaceInputWithValue(code, userInput, language)
      console.log('Modified code:', modifiedCode)
      console.log('Variable type detection for C++:', language === 'cpp' ? 'enabled' : 'not applicable')
      
      // Execute based on language
      if (language === 'python') {
        await executePythonWithInput(modifiedCode)
      } else if (language === 'javascript') {
        executeJavaScriptWithInput(modifiedCode)
      } else if (['c', 'cpp', 'java'].includes(language)) {
        await executeCompiledLanguageWithInput(modifiedCode, language)
      }
      
    } catch (error) {
      console.error('Execution with input error:', error)
      setOutput(`Error: ${error.message}`)
    }
    
    console.log('=== continueExecutionWithInput END ===')
  }

  const executePythonWithInput = async (modifiedCode) => {
    const langId = languageToJudge0['python']
    console.log('Sending Python code with input to Judge0:', { langId, codeLength: modifiedCode.length })
    
    const res = await axios.post(
      'https://ce.judge0.com/submissions?base64_encoded=true&wait=true',
      {
        source_code: btoa(modifiedCode),
        language_id: langId
      },
      {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 10000
      }
    )
    
    console.log('Judge0 Python with Input Response:', res.data)
    
    const { stdout, stderr, compile_output, message, status } = res.data
    
    // Decode base64 responses
    const decodedStdout = stdout ? atob(stdout) : ''
    const decodedStderr = stderr ? atob(stderr) : ''
    const decodedCompileOutput = compile_output ? atob(compile_output) : ''
    
    if (status && status.id !== 3) {
      let errorMessage = ''
      
      switch (status.id) {
        case 6: // Compilation Error
          errorMessage = decodedCompileOutput || decodedStderr || 'Compilation Error'
          break
        case 7: // Runtime Error
          errorMessage = decodedStderr || 'Runtime Error'
          break
        default:
          errorMessage = message || 'Execution Error'
      }
      
      setOutput(errorMessage)
    } else {
      if (decodedStdout) {
        setOutput(decodedStdout)
      } else if (decodedStderr) {
        setOutput(decodedStderr)
      } else {
        setOutput('Code executed successfully (no output)')
      }
    }
  }

  const executeJavaScriptWithInput = (modifiedCode) => {
    console.log('Executing JavaScript with input:', modifiedCode)
    
    let logs = []
    const originalLog = console.log
    console.log = (...args) => {
      logs.push(args.map(String).join(' '))
      originalLog(...args)
    }
    
    try {
      // eslint-disable-next-line no-eval
      eval(modifiedCode)
    } finally {
      console.log = originalLog
    }
    
    if (logs.length > 0) {
      setOutput(logs.join('\n'))
    } else {
      setOutput('JavaScript code executed (no output)')
    }
  }

  const executeCompiledLanguageWithInput = async (modifiedCode, lang) => {
    const langId = languageToJudge0[lang]
    console.log(`Sending ${lang} code with input to Judge0:`, { langId, codeLength: modifiedCode.length })
    
    const res = await axios.post(
      'https://ce.judge0.com/submissions?base64_encoded=true&wait=true',
      {
        source_code: btoa(modifiedCode),
        language_id: langId
      },
      {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 10000
      }
    )
    
    console.log(`Judge0 ${lang} with Input Response:`, res.data)
    
    const { stdout, stderr, compile_output, message, status } = res.data
    
    // Decode base64 responses
    const decodedStdout = stdout ? atob(stdout) : ''
    const decodedStderr = stderr ? atob(stderr) : ''
    const decodedCompileOutput = compile_output ? atob(compile_output) : ''
    
    if (status && status.id !== 3) {
      let errorMessage = ''
      
      switch (status.id) {
        case 6: // Compilation Error
          errorMessage = decodedCompileOutput || decodedStderr || 'Compilation Error'
          break
        case 7: // Runtime Error
          errorMessage = decodedStderr || 'Runtime Error'
          break
        default:
          errorMessage = message || 'Execution Error'
      }
      
      setOutput(errorMessage)
    } else {
      if (decodedStdout) {
        setOutput(decodedStdout)
      } else if (decodedStderr) {
        setOutput(decodedStderr)
      } else {
        setOutput(`${lang} code executed successfully (no output)`)
      }
    }
  }

  const continuePythonExecution = async (userInput) => {
    console.log('=== continuePythonExecution START ===')
    console.log('userInput:', userInput)
    
    // Continue Python execution with provided input using Judge0 API
    if (userInput) {
      console.log('Continuing Python execution with input:', userInput)
      console.log('Original code:', code)
      
      try {
        setOutput('Processing input...')
        
        // Prepare code with input - replace input() with the actual input
        let pythonCode = code
        pythonCode = pythonCode.replace(/input\s*\(\s*["']([^"']*)["']?\s*\)/g, `"${userInput}"`)
        
        console.log('Modified code:', pythonCode)
        
        // Send to Judge0 API
        const langId = languageToJudge0['python']
        console.log('Sending Python code with input to Judge0:', { langId, codeLength: pythonCode.length })
        
        const res = await axios.post(
          'https://ce.judge0.com/submissions?base64_encoded=true&wait=true',
          {
            source_code: pythonCode,
            language_id: langId
          },
          {
            headers: {
              'Content-Type': 'application/json'
            },
            timeout: 10000
          }
        )
        
        console.log('Judge0 Python with Input Response:', res.data)
        
        const { stdout, stderr, compile_output, message, status } = res.data
        
        if (status && status.id !== 3) {
          let errorMessage = ''
          
          switch (status.id) {
            case 6: // Compilation Error
              errorMessage = compile_output || stderr || 'Compilation Error'
              break
            case 7: // Runtime Error
              errorMessage = stderr || 'Runtime Error'
              break
            default:
              errorMessage = message || 'Execution Error'
          }
          
          setOutput(errorMessage)
        } else {
          if (stdout) {
            setOutput(stdout)
            console.log('Output set to:', stdout)
          } else if (stderr) {
            setOutput(stderr)
            console.log('Output set to:', stderr)
          } else {
            setOutput('Code executed successfully (no output)')
            console.log('Output set to: Code executed successfully (no output)')
          }
        }
        
      } catch (error) {
        console.error('Judge0 Python execution error:', error)
        
        if (error.response) {
          setOutput(`API Error: ${error.response.status} - ${error.response.statusText}`)
        } else if (error.request) {
          setOutput('Network Error: Unable to connect to Judge0 API')
        } else {
          setOutput(`Python Error: ${error.message}`)
        }
      }
    } else {
      console.log('No userInput provided')
    }
    
    console.log('=== continuePythonExecution END ===')
  }

  const handleRun = async () => {
    if (!code.trim()) {
      setOutput('No code to run.')
      return
    }
    
    // Universal input detection for all languages
    const inputMatches = detectInputCalls(code, language)
    
    if (inputMatches.length > 0) {
      // Code has input calls - show input prompt
      const firstInput = inputMatches[0]
      const prompt = getInputPrompt(firstInput, language)
      
      setWaitingForInput(true)
      setInputPrompt(prompt)
      setOutput(`Waiting for input: ${prompt}`)
      return
    }
    
    // No input calls - execute normally based on language
    if (language === 'javascript') {
      try {
        let logs = []
        const originalLog = console.log
        console.log = (...args) => {
          logs.push(args.map(String).join(' '))
          originalLog(...args)
        }
        let result
        try {
          // eslint-disable-next-line no-eval
          result = eval(code)
        } finally {
          console.log = originalLog
        }
        // Show logs if any, otherwise show result (if not undefined)
        if (logs.length > 0) {
          setOutput(logs.join('\n'))
        } else if (typeof result !== 'undefined') {
          setOutput(String(result))
        } else {
          setOutput('Code executed successfully (no output)')
        }
      } catch (err) {
        // Enhanced JavaScript error handling
        let errorMessage = err.message || 'Unknown error'
        
        // Add more context for common errors
        if (err.name === 'SyntaxError') {
          errorMessage = `Syntax Error: ${err.message}`
        } else if (err.name === 'ReferenceError') {
          errorMessage = `Reference Error: ${err.message}`
        } else if (err.name === 'TypeError') {
          errorMessage = `Type Error: ${err.message}`
        } else if (err.name === 'RangeError') {
          errorMessage = `Range Error: ${err.message}`
        } else if (err.name === 'EvalError') {
          errorMessage = `Eval Error: ${err.message}`
        }
        
        setOutput(errorMessage)
      }
    } else if (language === 'python') {
      // Use Judge0 API for proper Python execution
      try {
        setOutput('Running Python code...')
        
        // No input() calls - execute with Judge0 API
        const langId = languageToJudge0[language]
        console.log('Sending Python code to Judge0:', { language, langId, codeLength: code.length })
        
        const res = await axios.post(
          'https://ce.judge0.com/submissions?base64_encoded=true&wait=true',
          {
            source_code: btoa(code),
            language_id: langId
          },
          {
            headers: {
              'Content-Type': 'application/json'
            },
            timeout: 10000
          }
        )
        
        console.log('Judge0 Python Response:', res.data)
        
        const { stdout, stderr, compile_output, message, status } = res.data
        
        // Decode base64 responses
        const decodedStdout = stdout ? atob(stdout) : ''
        const decodedStderr = stderr ? atob(stderr) : ''
        const decodedCompileOutput = compile_output ? atob(compile_output) : ''
        
        if (status && status.id !== 3) {
          let errorMessage = ''
          
          switch (status.id) {
            case 6: // Compilation Error
              errorMessage = decodedCompileOutput || decodedStderr || 'Compilation Error'
              break
            case 7: // Runtime Error
              errorMessage = decodedStderr || 'Runtime Error'
              break
            default:
              errorMessage = message || 'Execution Error'
          }
          
          setOutput(errorMessage)
        } else {
          if (decodedStdout) {
            setOutput(decodedStdout)
          } else if (decodedStderr) {
            setOutput(decodedStderr)
          } else {
            setOutput('Python code executed (no output)')
          }
        }
        
      } catch (err) {
        console.error('Judge0 Python Error:', err)
        
        if (err.response) {
          setOutput(`API Error: ${err.response.status} - ${err.response.statusText}`)
        } else if (err.request) {
          setOutput('Network Error: Unable to connect to Judge0 API')
        } else {
          setOutput(`Python Error: ${err.message}`)
        }
      }
    } else if (['c', 'cpp', 'java'].includes(language)) {
      setOutput('Running...')
      try {
        const langId = languageToJudge0[language]
        console.log('Sending code to Judge0:', { language, langId, codeLength: code.length })
        
        // Try Judge0 API with proper error handling
        const res = await axios.post(
          'https://ce.judge0.com/submissions?base64_encoded=true&wait=true',
          {
            source_code: btoa(code),
            language_id: langId
          },
          {
            headers: {
              'Content-Type': 'application/json'
            },
            timeout: 10000 // 10 second timeout
          }
        )
        
        console.log('Judge0 Response:', res.data)
        console.log('Response status:', res.status)
        console.log('Response headers:', res.headers)
        
        const { stdout, stderr, compile_output, message, status } = res.data
        
        // Decode base64 responses
        const decodedStdout = stdout ? atob(stdout) : ''
        const decodedStderr = stderr ? atob(stderr) : ''
        const decodedCompileOutput = compile_output ? atob(compile_output) : ''
        
        // Handle different execution statuses
        if (status && status.id !== 3) { // Status 3 = Accepted
          let errorMessage = ''
          
          switch (status.id) {
            case 1: // In Queue
              errorMessage = 'Code is in queue...'
              break
            case 2: // Processing
              errorMessage = 'Code is being processed...'
              break
            case 4: // Wrong Answer
              errorMessage = 'Wrong Answer'
              break
            case 5: // Time Limit Exceeded
              errorMessage = 'Time Limit Exceeded'
              break
            case 6: // Compilation Error
              errorMessage = decodedCompileOutput || decodedStderr || 'Compilation Error'
              break
            case 7: // Runtime Error
              errorMessage = decodedStderr || 'Runtime Error'
              break
            case 8: // Presentation Error
              errorMessage = 'Presentation Error'
              break
            case 9: // Memory Limit Exceeded
              errorMessage = 'Memory Limit Exceeded'
              break
            case 10: // Output Limit Exceeded
              errorMessage = 'Output Limit Exceeded'
              break
            case 11: // Internal Error
              errorMessage = 'Internal Error'
              break
            case 12: // Exec Format Error
              errorMessage = 'Exec Format Error'
              break
            default:
              errorMessage = message || 'Unknown Error'
          }
          
          setOutput(errorMessage)
        } else {
          // Success case - show output
          if (decodedStdout) {
            setOutput(decodedStdout)
          } else if (decodedStderr) {
            setOutput(decodedStderr)
          } else if (decodedCompileOutput) {
            setOutput(decodedCompileOutput)
          } else if (message) {
            setOutput(message)
          } else {
            setOutput('No output.')
          }
        }
        
      } catch (err) {
        console.error('Judge0 API Error:', err)
        
        if (err.response) {
          // Server responded with error status
          const errorData = err.response.data
          console.log('Error data:', errorData)
          
          if (errorData && errorData.message) {
            setOutput(`API Error: ${errorData.message}`)
          } else if (errorData && errorData.error) {
            setOutput(`API Error: ${errorData.error}`)
          } else if (errorData && typeof errorData === 'string') {
            setOutput(`API Error: ${errorData}`)
          } else {
            setOutput(`HTTP Error ${err.response.status}: ${err.response.statusText}\n\nResponse: ${JSON.stringify(errorData, null, 2)}`)
          }
        } else if (err.request) {
          // Network error
          setOutput('Network Error: Unable to connect to Judge0 API\n\nFallback: Use JavaScript for testing or set up a local development environment.')
        } else if (err.code === 'ECONNABORTED') {
          // Timeout error
          setOutput('Request timeout: Judge0 API took too long to respond\n\nTry again or use JavaScript for testing.')
        } else {
          // Other error
          setOutput('Error running code: ' + err.message)
        }
      }
    } else {
      setOutput('Run not implemented for this language.')
    }
  }

  // Join/leave project room for real-time file/folder creation
  useEffect(() => {
    if (!socketRef.current) {
      console.log('Socket not available for project room join')
      return
    }

    // Leave previous project room
    if (prevProjectIdRef.current && prevProjectIdRef.current !== projectId) {
      console.log('Leaving project room:', prevProjectIdRef.current)
      socketRef.current.emit('leave-project', prevProjectIdRef.current)
    }
    
    // Join new project room
    if (projectId) {
      console.log('Joining project room:', projectId)
      socketRef.current.emit('join-project', projectId)
      prevProjectIdRef.current = projectId
      
      // Listen for join confirmation
      const handleJoinedProject = (data) => {
        console.log('Successfully joined project:', data)
      }
      socketRef.current.on('joined-project', handleJoinedProject)
      
      // Clean up listener
      return () => {
        socketRef.current?.off('joined-project', handleJoinedProject)
      }
    }
  }, [projectId])

  useEffect(() => {
    if (!socketRef.current) {
      console.log('Socket not available for file events')
      return
    }

    const handleFileCreated = (data) => {
      console.log('File created event received:', data)
      console.log('Current projectId:', projectId)
      console.log('File project:', data?.file?.project)
      
      if (data?.file?.project === projectId) {
        console.log('File belongs to current project, adding to list')
        setFiles(prevFiles => {
          // Avoid duplicates
          if (prevFiles.some(f => f.id === data.file.id)) {
            console.log('File already exists in list, skipping')
            return prevFiles
          }
          console.log('Adding new file to list:', data.file.name)
          return [...prevFiles, data.file]
        })
      } else {
        console.log('File does not belong to current project, ignoring')
      }
    }
    
    const handleProjectFiles = (data) => {
      console.log('Project files event received:', data)
      if (data?.projectId === projectId && Array.isArray(data.files)) {
        console.log('Syncing full file list for project:', projectId)
        setFiles(data.files)
      }
    }

    // Add event listeners
    socketRef.current.on('file-created', handleFileCreated)
    socketRef.current.on('project-files', handleProjectFiles)

    return () => {
      if (socketRef.current) {
        socketRef.current.off('file-created', handleFileCreated)
        socketRef.current.off('project-files', handleProjectFiles)
      }
    }
  }, [projectId])

  return (
    <div className="h-screen w-screen flex flex-col bg-premium">
      <Header onRun={handleRun} socketConnected={socketConnected} />
      <div className="flex-1 flex min-h-0 h-full">
        <Sidebar
          files={files}
          width={sidebarWidth}
          collapsed={sidebarCollapsed}
          onToggle={toggleSidebar}
          onMouseDown={handleSidebarMouseDown}
          onOpen={(f) => {
            if (f.isFolder) {
              setActiveFolderId(f.id)
              return
            }
            setActiveFile(f)
            setCode(f.content || '')
            setLanguage(f.language || 'javascript')
          }}
          activeFolderId={activeFolderId}
          activeFileId={activeFile?.id || null}
          onSelectFolder={(id) => setActiveFolderId(id)}
          onCreateFile={() => { 
            setCreateError('')
            setCreateType('file')
            setCreateName('')
            setShowCreate(true)
            clearSavedState() // Clear saved state when creating new file
          }}
          onCreateFolder={() => { setCreateError(''); setCreateType('folder'); setCreateName(''); setShowCreate(true) }}
          onRefresh={async () => {
            if (projectId) {
              try {
                console.log('Manual refresh triggered')
                const filesRes = await api.get(`/files/project/${projectId}`)
                const list = filesRes.data?.data?.files || []
                setFiles(list)
                console.log('Files refreshed:', list.length)
              } catch (e) {
                console.error('Refresh failed:', e)
              }
            }
          }}
          onDownloadFile={downloadFile}
          onDownloadFolder={downloadFolder}
          onDownloadProject={downloadProject}
          disabled={!projectId}
        />
        <main className="flex-1 flex min-w-0 overflow-hidden h-full">
          <div className="flex-1 flex flex-col h-full min-h-0">
            <div className="h-12 border-b border-white/10 flex items-center justify-between px-3 glass surface-gradient relative z-10">
              <div className="text-sm text-muted/80 flex items-center gap-3">
                <select className="input w-auto py-1" value={projectId || ''} onChange={async (e) => {
                  const pid = e.target.value
                  if (pid === '__new__') {
                    // open modal and reset selection back to current project
                    setShowProjectModal(true)
                    setNewProjectName('')
                    return
                  }
                  setProjectId(pid)
                  const filesRes = await api.get(`/files/project/${pid}`)
                  const list = filesRes.data?.data?.files || []
                  setFiles(list)
                  
                  // Try to restore saved file for this project
                  const savedFileId = localStorage.getItem('currentFileId')
                  let fileToLoad = null
                  
                  if (savedFileId) {
                    fileToLoad = list.find(f => f.id === savedFileId && !f.isFolder)
                  }
                  
                  // If saved file not found, use first file
                  if (!fileToLoad) {
                    fileToLoad = list.find(f => !f.isFolder)
                  }
                  
                  if (fileToLoad) { 
                    setActiveFile(fileToLoad)
                    setCode(fileToLoad.content || '')
                    setLanguage(fileToLoad.language || 'javascript')
                  } else { 
                    setActiveFolderId(list.find(f=>f.isFolder)?.id || null)
                    setActiveFile(null)
                  }
                }}>
                  {projects.length === 0 && <option value="">No projects</option>}
                  {projects.map(p => (<option key={p.id} value={p.id}>{p.name}</option>))}
                  <option value="__new__">➕ New project…</option>
                </select>
                <span>{activeFile ? activeFile.name : 'No file selected'}</span>
              </div>
              <div className="flex gap-2">
                <button className="btn btn-ghost" onClick={handleSave}>Save</button>
              </div>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden h-full">
              <EditorPane
                key={`editor-${waitingForInput}-${inputValue}`}
                value={code}
                language={language}
                onChange={handleCodeChange}
                output={output}
                waitingForInput={waitingForInput}
                inputPrompt={inputPrompt}
                inputValue={inputValue}
                onInputChange={handleInputChange}
                onInputSubmit={handleInputSubmit}
              />
            </div>
          </div>
        </main>
      </div>

      <Modal open={showCreate} title={`Create ${createType}`} onClose={() => setShowCreate(false)}>
        <div className="space-y-3">
          {projects.length === 0 && (
            <div className="text-sm text-muted/70">
              You don't have any projects yet.
              <div className="mt-2 flex gap-2">
                <button className="btn btn-primary" onClick={async () => {
                  try {
                    const res = await api.post('/projects', { name: 'My Project', description: 'New project' })
                    const newProject = res.data?.data?.project
                    const refreshed = await api.get('/projects')
                    const listProjects = refreshed.data?.data?.projects || []
                    setProjects(listProjects)
                    setProjectId(newProject?.id || listProjects[0]?.id || null)
                  } catch (e) {}
                }}>Create Project</button>
              </div>
            </div>
          )}
          <input className="input" placeholder={`${createType} name e.g. main.js`} value={createName} onChange={e=>{ setCreateError(''); setCreateName(e.target.value) }} />
          {createError && <div className="text-red-300 text-sm">{createError}</div>}
          <div className="flex justify-end gap-2">
            <button className="btn btn-ghost" onClick={() => setShowCreate(false)}>Cancel</button>
            <button className="btn btn-primary disabled:opacity-50" disabled={!projectId || !createName.trim() || createLoading} onClick={async () => {
              setCreateError('')
              if (!projectId) { setCreateError('Select or create a project first.'); return }
              if (!createName.trim()) { setCreateError('Enter a valid name.'); return }
              setCreateLoading(true)
              try {
                const payload = {
                  name: createName.trim(),
                  path: files.find(f => f.id === activeFolderId)?.path || '/',
                  project: projectId,
                  isFolder: createType === 'folder',
                  parentFolder: activeFolderId || null,
                  content: createType === 'file' ? '' : undefined
                }
                const response = await api.post('/files', payload)
                const createdFile = response.data?.data?.file
                
                console.log('File created successfully:', createdFile)
                
                // Add the file to the list immediately (optimistic update)
                if (createdFile) {
                  setFiles(prevFiles => {
                    // Avoid duplicates
                    if (prevFiles.some(f => f.id === createdFile.id)) {
                      console.log('File already exists in list, skipping optimistic update')
                      return prevFiles
                    }
                    console.log('Adding file to list via optimistic update:', createdFile.name)
                    return [...prevFiles, createdFile]
                  })
                  
                  // If it's a file (not folder), open it immediately
                  if (!createdFile.isFolder) {
                    setActiveFile(createdFile)
                    setCode(createdFile.content || '')
                    setLanguage(createdFile.language || 'javascript')
                  }
                }
                setShowCreate(false)
              } catch (e) {
                setCreateError(e?.response?.data?.message || 'Failed to create')
              } finally {
                setCreateLoading(false)
              }
            }}>Create</button>
          </div>
        </div>
      </Modal>

      <Modal open={showProjectModal} title="New Project" onClose={() => setShowProjectModal(false)}>
        <div className="space-y-3">
          <input className="input" placeholder="Project name" value={newProjectName} onChange={e=>setNewProjectName(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button className="btn btn-ghost" onClick={() => setShowProjectModal(false)}>Cancel</button>
            <button className="btn btn-primary disabled:opacity-50" disabled={!newProjectName.trim() || creatingProject} onClick={async () => {
              setCreatingProject(true)
              try {
                const res = await api.post('/projects', { name: newProjectName.trim(), description: '' })
                const created = res.data?.data?.project
                const refreshed = await api.get('/projects')
                const listProjects = refreshed.data?.data?.projects || []
                setProjects(listProjects)
                setProjectId(created?.id || listProjects[0]?.id || null)
                if (created?.id) {
                  const filesRes = await api.get(`/files/project/${created.id}`)
                  const list = filesRes.data?.data?.files || []
                  setFiles(list)
                  setActiveFile(null)
                  setActiveFolderId(list.find(f=>f.isFolder)?.id || null)
                }
                setShowProjectModal(false)
              } catch (e) {
                setToast({ message: e?.response?.data?.message || 'Failed to create project', type: 'error' })
                setTimeout(() => setToast({ message: '', type: 'success' }), 2000)
              } finally {
                setCreatingProject(false)
              }
            }}>Create</button>
          </div>
        </div>
      </Modal>

      <Toast message={toast.message} type={toast.type} />
    </div>
  )
}

