export default function Modal({ open, title, children, onClose }) {
  console.log('Modal render - open:', open, 'title:', title);
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full max-w-md card p-5 animate-in fade-in zoom-in">
        <div className="text-white text-lg font-semibold mb-2">{title}</div>
        {children}
      </div>
    </div>
  )
}

