import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { AxiosError, type AxiosResponse } from 'axios'
import type { Component } from 'vue'
import LoginView from '../LoginView.vue'
import RegisterView from '../RegisterView.vue'
import { useAuthStore } from '@/stores/auth'

async function setup(view: Component, url: string) {
  const page = { template: '<div />' }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      ...['login', 'register', 'forgot-password'].map((name) => ({ path: `/${name}`, name, component: page })),
      { path: '/:rest(.*)*', component: page },
    ],
  })
  await router.push(url)
  return { router, wrapper: mount(view, { global: { plugins: [router] } }) }
}

beforeEach(() => setActivePinia(createPinia()))

describe('LoginView', () => {
  it.each([
    ['/login?redirect=/inventory/ledger?page=2', '/inventory/ledger?page=2'],
    ['/login?redirect=//evil.com', '/'],
    ['/login?redirect=https://evil.com', '/'],
    ['/login', '/'],
  ])('%s goes to %s', async (url, expected) => {
    const { router, wrapper } = await setup(LoginView, url)
    vi.spyOn(useAuthStore(), 'login').mockResolvedValue()
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe(expected)
  })
})

describe('RegisterView', () => {
  it('shows the errors under the fields', async () => {
    const { wrapper } = await setup(RegisterView, '/register')
    const data = { message: 'Invalid', errors: { email: ['The email has already been taken.'], password: ['Too short.'] } }
    vi.spyOn(useAuthStore(), 'register').mockRejectedValue(
      new AxiosError('failed', undefined, undefined, undefined, { status: 422, data } as AxiosResponse),
    )
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(wrapper.findAll('[role="alert"]').map((e) => e.text())).toEqual([
      'The email has already been taken.', 'Too short.',
    ])
  })
})
