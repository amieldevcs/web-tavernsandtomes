import axios from "axios";

export const TOKEN_KEY = 'dnd_token'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    // Without this, Laravel answers validation errors with an HTML redirect
    // instead of JSON (422).
    Accept: 'application/json',
  },
})


api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})