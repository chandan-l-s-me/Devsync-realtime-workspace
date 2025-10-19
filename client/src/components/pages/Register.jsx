import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { auth } from '@/lib/auth.jsx'

export default function Register() {
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await auth.register({ username, email, password })
      navigate('/app')
    } catch (e) {
      setError(e?.response?.data?.message || 'Registration failed')
    }
  }

  return (
    <div className="min-h-screen bg-premium flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="card p-8">
          <div className="flex flex-col items-center mb-8">
            <div className="h-16 w-16 rounded-lg flex items-center justify-center mb-6">
              <img 
                src="/src/img/logo.png" 
                alt="DevSync Logo" 
                className="w-full h-full object-contain rounded-lg"
              />
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">Create account</h1>
            <p className="text-muted/70 text-center">Join DevSync and start coding</p>
          </div>
          
          {error && (
            <div className="mb-6 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
              <div className="text-red-300 text-sm">{error}</div>
            </div>
          )}
          
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-white/90 mb-2">Username</label>
              <input 
                className="input w-full" 
                placeholder="Choose a username" 
                value={username} 
                onChange={e=>setUsername(e.target.value)} 
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-white/90 mb-2">Email</label>
              <input 
                className="input w-full" 
                placeholder="Enter your email" 
                value={email} 
                onChange={e=>setEmail(e.target.value)} 
                type="email"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-white/90 mb-2">Password</label>
              <input 
                className="input w-full" 
                placeholder="Create a password" 
                type="password" 
                value={password} 
                onChange={e=>setPassword(e.target.value)} 
                required
              />
            </div>
            <button className="btn btn-primary w-full py-3 text-lg font-medium" type="submit">
              Create Account
            </button>
          </form>
          
          <div className="mt-6 text-center">
            <p className="text-muted/70">
              Already have an account? 
              <Link to="/login" className="text-primary hover:text-primary/80 font-medium ml-1">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

