import { useMemo, useState } from 'react'

function buildTree(files) {
  const byId = Object.fromEntries(files.map(f => [String(f.id), { ...f, children: [] }]))
  const roots = []
  for (const f of files) {
    if (f.parentFolder) {
      const parent = byId[String(f.parentFolder)]
      if (parent) parent.children.push(byId[String(f.id)])
      else roots.push(byId[String(f.id)])
    } else {
      roots.push(byId[String(f.id)])
    }
  }
  return roots
}

function Node({ node, level, onOpen, expanded, setExpanded, onSelectFolder, activeFolderId, activeFileId, onDownloadFile, onDownloadFolder }) {
  const isOpen = expanded.has(node.id)
  const toggle = () => {
    if (!node.isFolder) { onOpen(node); return }
    const next = new Set(expanded)
    if (isOpen) next.delete(node.id); else next.add(node.id)
    setExpanded(next)
    onSelectFolder?.(node.id)
  }
  return (
    <li>
      <div className={`item flex items-center justify-between group ${node.isFolder ? (activeFolderId===node.id ? 'item-active' : '') : (activeFileId===node.id ? 'item-active' : '')}`} onClick={toggle} style={{ paddingLeft: 8 + level * 12 }}>
        <div className="flex items-center gap-2">
          <span className="text-sm">{node.isFolder ? (isOpen ? '📂' : '📁') : '📄'}</span>
          <span className="text-sm text-muted/90">{node.name}</span>
        </div>
        <div className="flex items-center gap-2">
          {!node.isFolder && <span className="badge">{node.language || 'text'}</span>}
          <button
            className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-white/10 rounded"
            onClick={(e) => {
              e.stopPropagation()
              if (node.isFolder) {
                onDownloadFolder?.(node)
              } else {
                onDownloadFile?.(node)
              }
            }}
            title={node.isFolder ? 'Download folder as zip' : 'Download file'}
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </button>
        </div>
      </div>
      {node.isFolder && isOpen && node.children?.length > 0 && (
        <ul className="divide-y divide-white/5">
          {node.children.map(child => (
            <Node key={child.id} node={child} level={level + 1} onOpen={onOpen} expanded={expanded} setExpanded={setExpanded} onSelectFolder={onSelectFolder} activeFolderId={activeFolderId} activeFileId={activeFileId} onDownloadFile={onDownloadFile} onDownloadFolder={onDownloadFolder} />
          ))}
        </ul>
      )}
    </li>
  )
}

export default function Sidebar({ files = [], onCreateFile, onCreateFolder, onOpen, activeFolderId, activeFileId, onSelectFolder, onRefresh, onDownloadFile, onDownloadFolder, onDownloadProject, disabled, width = 288, collapsed = false, onToggle, onMouseDown }) {
  const [expanded, setExpanded] = useState(new Set(activeFolderId ? [activeFolderId] : []))
  // keep expanded in sync with selected folder
  const [prevActive, setPrevActive] = useState(activeFolderId)
  if (prevActive !== activeFolderId) {
    setPrevActive(activeFolderId)
    setExpanded(new Set(activeFolderId ? [activeFolderId] : []))
  }
  const [query, setQuery] = useState('')
  const tree = useMemo(() => {
    const t = buildTree(files)
    if (!query.trim()) return t
    const q = query.toLowerCase()
    const filterNode = (n) => {
      const selfMatch = n.name.toLowerCase().includes(q)
      if (n.isFolder) {
        const children = n.children.map(filterNode).filter(Boolean)
        if (selfMatch || children.length) return { ...n, children }
        return null
      }
      return selfMatch ? n : null
    }
    return t.map(filterNode).filter(Boolean)
  }, [files, query])
  if (collapsed) {
    return (
      <div className="flex flex-col">
        <aside className="w-12 h-full border-r border-white/10 sidebar-dark flex flex-col items-center py-3 gap-2">
          <button
            onClick={onToggle}
            className="p-2 rounded hover:bg-white/10 transition-colors"
            title="Expand sidebar"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
          <button
            onClick={onRefresh}
            className="p-2 rounded hover:bg-white/10 transition-colors"
            title="Refresh files"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </aside>
        <div
          className="w-1 h-full bg-white/10 hover:bg-white/20 cursor-col-resize transition-colors"
          onMouseDown={onMouseDown}
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col">
      <aside 
        className="h-full border-r border-white/10 sidebar-dark p-3 flex flex-col gap-3"
        style={{ width: `${width}px` }}
      >
        {/* Collapse Button */}
        <div className="flex justify-between items-center mb-2">
          <h3 className="text-sm font-medium text-white/90">Files</h3>
          <button
            onClick={onToggle}
            className="p-1 rounded hover:bg-white/10 transition-colors"
            title="Collapse sidebar"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        </div>

        <div className="flex gap-2">
      <button
  className="btn btn-ghost w-full disabled:opacity-50 flex items-center gap-2"
  disabled={disabled}
  onClick={onCreateFile}
>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className="h-5 w-5"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z"
    />
  </svg>
  File
</button>

<button
  className="btn btn-ghost w-full disabled:opacity-50 flex items-center gap-2"
  disabled={disabled}
  onClick={onCreateFolder}
>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className="h-5 w-5"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M3 7a2 2 0 012-2h5l2 2h8a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"
    />
  </svg>
  Folder
</button>

      </div>
      
      {/* Refresh Button */}
      <div className="flex gap-2">
        <button
          className="btn btn-ghost w-full disabled:opacity-50 flex items-center gap-2"
          disabled={disabled}
          onClick={onRefresh}
          title="Refresh file list"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
          Refresh
        </button>
      </div>
      
      {/* Download Project Button */}
      <div className="flex gap-2">
        <button
          className="btn btn-ghost w-full disabled:opacity-50 flex items-center gap-2"
          disabled={disabled}
          onClick={onDownloadProject}
          title="Download entire project as zip"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          Download Project
        </button>
      </div>
      
      <div>
        <input className="input" placeholder="Search files..." value={query} onChange={e=>setQuery(e.target.value)} />
      </div>
      <div className="flex-1 overflow-auto rounded-md border border-white/10">
        <ul className="divide-y divide-white/5">
          {tree.map((n) => (
            <Node key={n.id} node={n} level={0} onOpen={onOpen} expanded={expanded} setExpanded={setExpanded} onSelectFolder={onSelectFolder} activeFolderId={activeFolderId} activeFileId={activeFileId} onDownloadFile={onDownloadFile} onDownloadFolder={onDownloadFolder} />
          ))}
          {tree.length === 0 && (
            <li className="px-3 py-6 text-center text-muted/60">No files yet</li>
          )}
        </ul>
      </div>
      </aside>
      <div
        className="w-1 h-full bg-white/10 hover:bg-white/20 cursor-col-resize transition-colors"
        onMouseDown={onMouseDown}
      />
    </div>
  )
}

