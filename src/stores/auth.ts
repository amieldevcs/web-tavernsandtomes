import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import api, { ensureCsrfCookie, rootUrl } from '@/api/client'
import { useCampaignStore } from '@/stores/campaign'
import { useNotificationStore } from '@/stores/notifications'
import type { LoginPayload, RegisterPayload, ResetPasswordPayload, User } from '@/types/auth'

export const useAuthStore = defineStore('auth', () => {
  // The logged-in user, or null. This is the ONLY source of truth for "am I
  // logged in?". There is no token in localStorage: the browser holds an
  // HttpOnly session cookie that JavaScript can't read.
  const user = ref<User | null>(null)

  const isAuthenticated = computed(() => user.value !== null)
  const isVerified = computed(() => !!user.value?.email_verified_at)

  // Ask the API "who am I?". 200 = logged in, anything else = not.
  async function fetchUser() {
    try {
      const { data } = await api.get<User>('/user')
      user.value = data
    } catch {
      user.value = null
    }
  }

  // Runs fetchUser once per page load. The router guard awaits this before
  // the first navigation, so a page refresh doesn't flash the login screen.
  let initPromise: Promise<void> | null = null
  function init() {
    initPromise ??= fetchUser()
    return initPromise
  }

  async function login(payload: LoginPayload) {
    // Force a fresh CSRF cookie: login starts a new session.
    await ensureCsrfCookie(true)
    await api.post(rootUrl('/login'), payload)
    await fetchUser()
  }

  // Fortify logs the user in as part of registering, so we just load them.
  async function register(payload: RegisterPayload) {
    await api.post(rootUrl('/register'), payload)
    await fetchUser()
  }

  async function logout() {
    try {
      await api.post(rootUrl('/logout'))
    } finally {
      user.value = null // even if the request failed, treat the UI as logged out
      useCampaignStore().reset() // forget the previous user's campaigns
      useNotificationStore().reset()
    }
  }

  // Both return Laravel's human-readable status message for the UI.
  async function forgotPassword(email: string) {
    const { data } = await api.post<{ message: string }>(rootUrl('/forgot-password'), { email })
    return data.message
  }

  async function resetPassword(payload: ResetPasswordPayload) {
    const { data } = await api.post<{ message: string }>(rootUrl('/reset-password'), payload)
    return data.message
  }

  async function resendVerification() {
    await api.post(rootUrl('/email/verification-notification'))
  }

  function clearUser() {
    user.value = null
    useCampaignStore().reset()
    useNotificationStore().reset()
  }

  return {
    user, isAuthenticated, isVerified,
    init, fetchUser, login, register, logout,
    forgotPassword, resetPassword, resendVerification, clearUser,
  }
})