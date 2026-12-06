import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL as string // http://localhost/api/v1

// Sanctum's CSRF route (and soon the login routes) live at the site root, not
// under /api/v1, so we derive the root from the API URL.
export const ROOT_URL = new URL(API_URL).origin // http://localhost

export const api = axios.create({
  baseURL: API_URL,

  // Send and accept cookies across origins
  withCredentials: true,

  // For cross origin
  withXSRFToken: true,

  headers: {
    // Without this, Laravel answers validation errors with an HTML redirect
    // instead of JSON (422).
    Accept: 'application/json',
  },
})

let csrfReady: Promise<void> |  null = null

export function ensureCsrfCookie(force = false): Promise<void> {
  if( force || !csrfReady ) {
    csrfReady = axios
      .get(`${ROOT_URL}/sanctum/csrf-cookie`, { withCredentials: true })
      .then(() => undefined)
      .catch((error)=> {
        csrfReady = null
        throw error
      })
  }

  return csrfReady
}


// Reading data (GET) doesn't need a CSRF Token, others do.
api.interceptors.request.use(async (config) => {
  const method = (config.method ?? 'get').toLowerCase()
  if(!['get', 'head', 'options'].includes(method)) {
    await ensureCsrfCookie()
  }

  return config
})