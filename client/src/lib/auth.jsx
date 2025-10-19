import { api, setToken, clearToken } from '@/lib/api'

export const auth = {
  async register({ username, email, password }) {
    const res = await api.post('/auth/register', { username, email, password })
    const token = res.data?.data?.token
    if (token) setToken(token)
    return res.data
  },
  async login(params = {}) {
    try {
      // Example usage:
      // auth.login({ email: "user@example.com", password: "password123" })
      if (typeof params !== 'object' || params === null) {
        throw new TypeError('Login requires an object with { email, password }')
      }

      // Debug incoming parameters
      console.log('Login parameters:', {
        type: typeof params,
        value: params instanceof Object ? '[Object]' : params
      });

      // Strict input validation
      if (!params || Object.keys(params).length === 0) {
        throw new Error('Login requires an object with { email, password }')
      }
      if (!('email' in params) || !('password' in params)) {
        throw new Error('Login requires both email and password fields')
      }

      const { email, password } = params

      // Validate types and empty values
      if (typeof email !== 'string' || typeof password !== 'string') {
        throw new Error('Email and password must be strings')
      }

      // Trim whitespace
      const trimmedEmail = email.trim()
      const trimmedPassword = password.trim()

      if (!trimmedEmail) {
        throw new Error('Email is required and cannot be empty')
      }
      if (!trimmedPassword) {
        throw new Error('Password is required and cannot be empty')
      }

      const res = await api.post('/auth/login', { 
        email: trimmedEmail, 
        password: trimmedPassword 
      })
      
      // Check if response has data
      if (!res.data || !res.data.data) {
        throw new Error('Invalid response format from server')
      }

      const token = res.data?.data?.token
      if (!token) {
        throw new Error('Authentication failed - Invalid credentials')
      }

      setToken(token)
      return res.data
    } catch (error) {
      console.error('Login error:', {
        correctUsage: 'auth.login({ email: "...", password: "..." })',
        received: params
      });
      // Handle Axios specific errors
      if (error.response) {
        if (error.response.status === 400) {
          throw new Error('Invalid email or password')
        }
        throw new Error(error.response.data.message || 'Login failed')
      }
      console.error('Login error:', error)
      throw error
    }
  },
  async me() {
    const res = await api.get('/auth/me')
    return res.data?.data?.user
  },
  async updateProfile(updateData) {
    const res = await api.put('/auth/update', updateData)
    return res.data
  },
  async logout() {
    await api.post('/auth/logout');
    clearToken()
  }
}
