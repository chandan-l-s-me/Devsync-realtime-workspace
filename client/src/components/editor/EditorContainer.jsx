import { useState } from 'react'
import EditorPane from './EditorPane'
import Header from '../layout/Header'

export default function EditorContainer() {
  const [code, setCode] = useState('')
  const [output, setOutput] = useState('')
  const [language, setLanguage] = useState('javascript') // Change as needed

  const handleRun = () => {
    // Only run if there is code
    console.log('Running code:', code)
    if (!code.trim()) {
      setOutput('No code to run.')
      return
    }
    if (language === 'javascript') {
      try {
        // eslint-disable-next-line no-eval
        const result = eval(code)
        setOutput(String(result))
      } catch (err) {
        setOutput(err.message)
      }
    } else {
      setOutput('Run not implemented for this language.')
    }
  }

  return (
    <div className="h-full flex flex-col">
      <Header onRun={handleRun} />
      <EditorPane
        value={code}
        language={language}
        onChange={setCode}
        output={output}
      />
    </div>
  )
}