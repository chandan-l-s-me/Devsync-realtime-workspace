import { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import Cookies from 'js-cookie'
import { auth } from '@/lib/auth.jsx'

export default function RequireAuth({ children }) {
  const [loading, setLoading] = useState(true)
  const [isAuthed, setIsAuthed] = useState(false)
  const location = useLocation()

  useEffect(() => {
    const check = async () => {
      const token = Cookies.get('token')
      if (!token) { setIsAuthed(false); setLoading(false); return }
      try {
        await auth.me()
        setIsAuthed(true)
      } catch {
        setIsAuthed(false)
      } finally {
        setLoading(false)
      }
    }
    check()
  }, [])

  if (loading) {
    return <div className="h-screen w-screen grid place-items-center text-muted/70">Loading...</div>
  }

  if (!isAuthed) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return children
}

