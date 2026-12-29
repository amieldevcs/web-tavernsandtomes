import axios, {type AxiosError, type InternalAxiosRequestConfig} from 'axios'

const API_URL: string =
  import.meta.env.VITE_API_URL ??
  (import.meta.env.DEV ? 'http://localhost/api/v1' : '')

if (!API_URL) {
  throw new Error('VITE_API_URL is not set. Add it to .env.local (see README).')
}

// Laravel's CSRF and auth route: the API address without /api/v1.
// Locally http://localhost, on Vercel /backend (vercel.json passes that on to the API,
// so the browser sees one site and the login cookie works).
// It must be a full address: axios puts its baseURL in front of anything that starts with "/".
export const ROOT_URL = new URL(API_URL, window.location.origin).href.replace(/\/api\/v1\/?$/, '')
export const rootUrl = (path: string) => `${ROOT_URL}${path}`

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,   // send cookies (needed for Sanctum SPA login)
  withXSRFToken: true,     // send the CSRF token cross-origin (axios 1.6+)
  headers: {
    Accept: 'application/json', // makes Laravel return JSON errors (422) instead of redirects
  },
})


// CSRF Cookies Hook
// Laravel hands out XSRF-Token cookie from this route. We all it once before the first request that exchanges data
// After that, every laravel response refreshes the cookie itself and axios re-read it per request
let csrfReady: Promise<void> | null = null

export function ensureCsrfCookie(force = false): Promise<void> {
  if( force || !csrfReady ) {
    csrfReady = axios
      .get(rootUrl('/sanctum/csrf-cookie'), { withCredentials: true })
      .then(() => undefined)
      .catch((error) => {
        csrfReady = null
        throw error
      })
  }
  return csrfReady
}

// Session Expired
let unauthorizedHandler: (() => void) | null = null
export function setUnauthorizedHandler(handler: () => void) {
  unauthorizedHandler = handler
}

api.interceptors.request.use( async (config) => {
  const method = (config.method ?? 'get').toLowerCase()
  if( !['get', 'head', 'options'].includes(method) ) {
    await ensureCsrfCookie()
  }
  
  return config
})

type RetryableConfig = InternalAxiosRequestConfig & { _csrfRetried?: boolean }

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetryableConfig | undefined
    const status = error.response?.status

    // 419 = CSRF token expired or missing
    // Fetch a fresh cookie and retry the same request exactly once
    if( 419 === status && config && !config._csrfRetried ) {
      config._csrfRetried = true
      await ensureCsrfCookie(true)
      return api(config)
    }

    // 401 = not logged in (anymore). Let the app decide what to do
    if( 401 === status ) unauthorizedHandler?.()
      

    return Promise.reject(error)
  }
)


export default api