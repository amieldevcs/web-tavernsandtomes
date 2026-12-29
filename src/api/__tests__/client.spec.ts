import { afterEach, describe, expect, it, vi } from 'vitest'

// The address is read when client.ts loads, so load it again for each setting.
async function loadClient(apiUrl: string) {
  vi.resetModules()
  vi.stubEnv('VITE_API_URL', apiUrl)
  return import('../client')
}

afterEach(() => vi.unstubAllEnvs())

describe('API addresses', () => {
  it('keeps account routes outside /api/v1 on the live site', async () => {
    const { default: api, rootUrl } = await loadClient('/backend/api/v1')
    const origin = window.location.origin

    for (const path of ['/login', '/register', '/logout', '/forgot-password', '/reset-password', '/email/verification-notification']) {
      expect(api.getUri({ url: rootUrl(path) })).toBe(`${origin}/backend${path}`)
    }
    expect(api.getUri({ url: '/user' })).toBe('/backend/api/v1/user')
  })

  it('uses the local API during development', async () => {
    const { default: api, rootUrl } = await loadClient('http://localhost/api/v1')

    expect(api.getUri({ url: rootUrl('/register') })).toBe('http://localhost/register')
    expect(api.getUri({ url: '/user' })).toBe('http://localhost/api/v1/user')
  })
})
