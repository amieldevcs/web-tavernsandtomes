import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,   // send cookies (needed for Sanctum SPA login)
  withXSRFToken: true,     // send the CSRF token cross-origin (axios 1.6+)
  headers: {
    Accept: 'application/json', // makes Laravel return JSON errors (422) instead of redirects
  },
})

export default api