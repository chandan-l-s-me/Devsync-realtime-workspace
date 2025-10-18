import axios from 'axios'
import Cookies from 'js-cookie'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

export const api = axios.create({ baseURL: API_BASE })

api.interceptors.request.use((config) => {
  const token = Cookies.get('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export function setToken(token) {
  Cookies.set('token', token, { expires: 7 })
}

export function clearToken() {
  Cookies.remove('token')
}

