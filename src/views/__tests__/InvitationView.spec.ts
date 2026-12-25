import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { AxiosError, type AxiosResponse } from 'axios'
import InvitationView from '../InvitationView.vue'
import { acceptInvitation, declineInvitation, fetchInvitation } from '@/api/invitations'
import { useAuthStore } from '@/stores/auth'
import { useCampaignStore } from '@/stores/campaign'
import type { Campaign, InvitationPreview } from '@/types/campaign'

vi.mock('@/api/invitations')

const invitation: InvitationPreview = {
  campaign_name: 'Lord of the Seeds',
  invited_by: 'Bram',
  email: 'alma@example.com',
  status: 'pending',
  expires_at: '2026-12-30T12:00:00+00:00',
  account_exists: true,
}
const alma = { id: 1, name: 'Alma', email: 'Alma@example.com', email_verified_at: '2026-12-01' }

const httpError = (status: number, message: string) =>
  new AxiosError('failed', undefined, undefined, undefined, { status, data: { message } } as AxiosResponse)

async function setup(preview: Partial<InvitationPreview> = {}, user: typeof alma | null = null) {
  vi.mocked(fetchInvitation).mockResolvedValue({ ...invitation, ...preview })
  const auth = useAuthStore()
  auth.user = user
  const campaign = useCampaignStore()
  vi.spyOn(campaign, 'refresh').mockResolvedValue()
  vi.spyOn(campaign, 'setCurrent').mockResolvedValue()

  const page = { template: '<div />' }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: ['home', 'campaign', 'forgot-password'].map((name) => ({ path: `/${name}`, name, component: page })),
  })
  await router.push('/home')
  const wrapper = mount(InvitationView, { props: { token: 'tok' }, global: { plugins: [router] } })
  await flushPromises()
  // GlyphButton draws each letter on its own, so compare without spaces.
  const text = () => wrapper.text().replace(/\s/g, '')
  const button = (label: string) =>
    wrapper.findAll('button').find((b) => b.text().replace(/\s/g, '') === label.replace(/\s/g, ''))
  return { wrapper, auth, campaign, router, text, button }
}

beforeEach(() => {
  setActivePinia(createPinia())
  vi.resetAllMocks()
})

describe('InvitationView', () => {
  it('lets someone with an account sign in, then accept', async () => {
    const { wrapper, auth, campaign, router, button } = await setup()
    vi.spyOn(auth, 'login').mockImplementation(async () => { auth.user = alma })
    vi.mocked(acceptInvitation).mockResolvedValue({ campaign_id: 'c1', campaign_name: 'Lord of the Seeds' } as Campaign)

    await wrapper.find('#invite-password').setValue('secret-123')
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(auth.login).toHaveBeenCalledWith({ email: 'alma@example.com', password: 'secret-123' })
    expect(acceptInvitation).not.toHaveBeenCalled() // signing in alone doesn't join

    await button('Accept invitation')!.trigger('click')
    await flushPromises()
    expect(acceptInvitation).toHaveBeenCalledWith('tok')
    expect(campaign.setCurrent).toHaveBeenCalledWith('c1')
    expect(router.currentRoute.value.name).toBe('campaign')
  })

  it('creates an account and joins in one go for someone new', async () => {
    const { wrapper, auth, router } = await setup({ account_exists: false })
    vi.spyOn(auth, 'register').mockImplementation(async () => { auth.user = alma })
    vi.mocked(acceptInvitation).mockResolvedValue({ campaign_id: 'c1' } as Campaign)

    await wrapper.find('#invite-name').setValue('Alma')
    await wrapper.find('#invite-new-password').setValue('secret-123')
    await wrapper.find('#invite-confirm-password').setValue('secret-123')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(auth.register).toHaveBeenCalledWith({
      name: 'Alma', email: 'alma@example.com', password: 'secret-123',
      password_confirmation: 'secret-123', invitation_token: 'tok',
    })
    expect(acceptInvitation).toHaveBeenCalledWith('tok')
    expect(router.currentRoute.value.name).toBe('campaign')
  })

  it('declines', async () => {
    const { button, text } = await setup({}, alma)
    vi.mocked(declineInvitation).mockResolvedValue()
    await button('Decline')!.trigger('click')
    await flushPromises()
    expect(declineInvitation).toHaveBeenCalledWith('tok')
    expect(text()).toContain('Thisinvitationwasdeclined.')
  })

  it('blocks another account and an unverified one', async () => {
    const other = await setup({}, { ...alma, email: 'bob@example.com' })
    expect(other.text()).toContain('bob@example.com')
    expect(other.button('Accept invitation')).toBeUndefined()

    const unverified = await setup({}, { ...alma, email_verified_at: null as unknown as string })
    expect(unverified.button('Resend verification email')).toBeDefined()
    expect(unverified.button('Accept invitation')).toBeUndefined()
  })

  it('shows why when the invitation closes while the page is open', async () => {
    const { button, text } = await setup({}, alma)
    vi.mocked(acceptInvitation).mockRejectedValue(httpError(410, 'gone'))
    vi.mocked(fetchInvitation).mockResolvedValue({ ...invitation, status: 'revoked' })
    await button('Accept invitation')!.trigger('click')
    await flushPromises()
    expect(text()).toContain('cancelledbythecampaignadmin')
  })

  it('tells an unknown link apart from a failed request', async () => {
    const { wrapper, text } = await setup()
    vi.mocked(fetchInvitation).mockRejectedValue(httpError(404, 'not found'))
    await wrapper.setProps({ token: 'nope' })
    await flushPromises()
    expect(text()).toContain("can'tfindthisinvitation")

    vi.mocked(fetchInvitation).mockRejectedValue(httpError(500, 'boom'))
    await wrapper.setProps({ token: 'other' })
    await flushPromises()
    expect(text()).toContain('Tryagain')
  })
})
