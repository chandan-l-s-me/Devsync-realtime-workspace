import React, { useState, useRef, useCallback } from 'react'
import MonacoEditor from '@monaco-editor/react'

export default function EditorPane({ value, language, onChange, output, waitingForInput, inputPrompt, inputValue, onInputChange, onInputSubmit }) {
  const [editorHeight, setEditorHeight] = useState(70) // Percentage
  const [isResizing, setIsResizing] = useState(false)
  const containerRef = useRef(null)

  // Debug logging
  console.log('EditorPane render - waitingForInput:', waitingForInput, 'inputPrompt:', inputPrompt, 'inputValue:', inputValue)

  const handleMouseDown = useCallback((e) => {
    e.preventDefault()
    setIsResizing(true)
  }, [])

  const handleMouseMove = useCallback((e) => {
    if (!isResizing || !containerRef.current) return
    
    const containerRect = containerRef.current.getBoundingClientRect()
    const newHeight = ((e.clientY - containerRect.top) / containerRect.height) * 100
    
    // Constrain between 20% and 80%
    const constrainedHeight = Math.min(Math.max(newHeight, 20), 80)
    setEditorHeight(constrainedHeight)
  }, [isResizing])

  const handleMouseUp = useCallback(() => {
    setIsResizing(false)
  }, [])

  // Add event listeners when resizing
  React.useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
      document.body.style.cursor = 'row-resize'
      document.body.style.userSelect = 'none'
    } else {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
  }, [isResizing, handleMouseMove, handleMouseUp])

  return (
    <div ref={containerRef} className="flex-1 min-w-0 overflow-hidden h-full flex flex-col">
      {/* Editor Section */}
      <div style={{ height: `${editorHeight}%`, minHeight: '100px' }}>
        <MonacoEditor
          height="100%"
          theme="hc-black"
          language={language}
          value={value}
          onChange={(v) => onChange(v ?? '')}
          options={{
            fontSize: 14,
            minimap: { enabled: false },
            smoothScrolling: true,
            scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8 },
          }}
        />
      </div>
      
      {/* Resize Handle */}
      <div
        className="h-1 bg-white/10 hover:bg-white/20 cursor-row-resize transition-colors flex items-center justify-center group"
        onMouseDown={handleMouseDown}
      >
        <div className="w-8 h-0.5 bg-white/30 group-hover:bg-white/50 rounded"></div>
      </div>
      
      {/* Output Section */}
      <div 
        className="bg-black text-white p-3 rounded min-h-[60px] overflow-auto flex-1"
        style={{ fontFamily: 'monospace', height: `${100 - editorHeight}%` }}
      >
        <div className="flex items-center justify-between mb-2">
          <strong>Output:</strong>
          <div className="text-xs text-gray-400">
            Drag the handle above to resize
          </div>
        </div>
        
        {/* Input Prompt Section */}
        {waitingForInput ? (
          <div className="space-y-3">
            <div className="text-yellow-400 font-medium">
              {inputPrompt}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => {
                  console.log('Input field onChange:', e.target.value)
                  onInputChange(e.target.value)
                }}
                onKeyPress={(e) => {
                  console.log('Input field onKeyPress:', e.key)
                  if (e.key === 'Enter') {
                    console.log('Enter pressed, calling onInputSubmit')
                    onInputSubmit()
                  }
                }}
                className="flex-1 px-3 py-2 bg-gray-800 border-gray-600 text-white placeholder-gray-400 focus:border-blue-500 border rounded focus:outline-none transition-all duration-200"
                placeholder="Enter your input here..."
                autoFocus
              />
              <button
                onClick={() => {
                  console.log('Submit button clicked')
                  onInputSubmit()
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded transition-all duration-200 font-medium"
              >
                Submit
              </button>
            </div>
          </div>
        ) : (
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
            {output || 'No output yet. Click "Run" to execute your code.'}
          </pre>
        )}
      </div>
    </div>
  )
}