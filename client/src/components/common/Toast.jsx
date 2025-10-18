export default function Toast({ message, type = 'success', onClose }) {
  if (!message) return null
  const color = type === 'error' ? 'bg-red-500/20 border-red-400/40 text-red-200' : 'bg-primary/30 border-primary/40 text-muted'
  return (
    <div className="fixed bottom-4 right-4 z-50">
      <div className={`px-4 py-2 rounded-md border shadow-soft glass ${color} max-w-sm`}>{message}</div>
    </div>
  )
}

