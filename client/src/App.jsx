import { Routes, Route, Navigate } from 'react-router-dom'
import Dashboard from '@/components/pages/Dashboard'
import Login from '@/components/pages/Login'
import Register from '@/components/pages/Register'
import RequireAuth from '@/components/auth/RequireAuth'
import Profile from '@/components/pages/Profile';
import EditorContainer from '@/components/editor/EditorContainer'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/app" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/app" element={<RequireAuth><Dashboard /></RequireAuth>} />
      <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
    </Routes>
  )
}

