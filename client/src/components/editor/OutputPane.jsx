export default function OutputPane({ output }) {
  return (
    <div className="w-[32%] min-w-[280px] h-full border-l border-white/10 bg-surface/60 glass p-3">
      <div className="text-sm text-muted/80 mb-2">Output</div>
      <pre className="h-[calc(100%-28px)] overflow-auto text-sm bg-black/30 rounded-md p-3 border border-white/10">
{output || 'Run the code to see output here...'}
      </pre>
    </div>
  )
}

