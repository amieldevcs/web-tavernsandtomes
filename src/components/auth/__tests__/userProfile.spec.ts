import { expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import UserProfile from '../UserProfile.vue'

vi.mock('@/api/client', () => ({ default: {} }))

it('opens the character sheet from the avatar menu, and closes the menu', async () => {
  setActivePinia(createPinia())
  const page = { template: '<div />' }
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: page }, { path: '/characters', name: 'characters', component: page }] })
  await router.push('/')
  const wrapper = mount(UserProfile, { attachTo: document.body, global: { plugins: [router] } })
  const menu = wrapper.get('#popover-user-tooltip')

  await wrapper.get('button').trigger('click')
  expect(menu.classes()).toContain('visible')
  await wrapper.findAll('a').find((a) => a.text() === 'Character Sheet')!.trigger('click')
  await flushPromises()
  expect(router.currentRoute.value.name).toBe('characters')
  expect(menu.classes()).toContain('invisible')
  wrapper.unmount()
})
