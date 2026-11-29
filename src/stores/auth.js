import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import {
  authAPI,
  clearApiTokens,
  extractErrorMessage,
  onSessionExpired,
  setApiTokens,
} from '@/services/api'
import { useCartStore } from './cart'
import { useToastStore } from './toast'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const initialized = ref(false)
  const loading = ref(false)

  const isAuthenticated = computed(() => Boolean(user.value))
  const isAdmin = computed(() => user.value?.role === 'ADMIN')

  let initPromise = null

  onSessionExpired(() => {
    const hadUser = Boolean(user.value)
    user.value = null
    clearApiTokens()
    if (hadUser) {
      const toast = useToastStore()
      toast.info('Your session has expired. Please sign in again.')
    }
  })

  async function initAuth() {
    if (initialized.value) return user.value
    if (initPromise) return initPromise

    initPromise = (async () => {
      try {
        const resp = await authAPI.me()
        user.value = resp.data
        const cartStore = useCartStore()
        await cartStore.loadAuthenticatedCart()
      } catch {
        user.value = null
        clearApiTokens()
      } finally {
        initialized.value = true
        initPromise = null
      }
      return user.value
    })()

    return initPromise
  }

  async function login(email, password) {
    loading.value = true
    try {
      const resp = await authAPI.login({ email, password })
      user.value = resp.data.user
      setApiTokens({
        accessToken: resp.data.access_token,
        csrfToken: resp.data.csrf_token,
      })
      initialized.value = true
      const cartStore = useCartStore()
      await cartStore.syncGuestCartToServer()
      return resp.data.user
    } finally {
      loading.value = false
    }
  }

  async function register(payload) {
    loading.value = true
    try {
      const resp = await authAPI.register(payload)
      user.value = resp.data.user
      setApiTokens({
        accessToken: resp.data.access_token,
        csrfToken: resp.data.csrf_token,
      })
      initialized.value = true
      const cartStore = useCartStore()
      await cartStore.syncGuestCartToServer()
      return resp.data.user
    } finally {
      loading.value = false
    }
  }

  async function refreshUser() {
    try {
      const resp = await authAPI.me()
      user.value = resp.data
      return user.value
    } catch {
      user.value = null
      return null
    }
  }

  async function logout() {
    try {
      await authAPI.logout()
    } catch {
      // Ignore network logout error and clear local state cleanly
    } finally {
      user.value = null
      clearApiTokens()
      const cartStore = useCartStore()
      cartStore.resetLocalOnly()
    }
  }

  async function logoutAllSessions() {
    try {
      await authAPI.logoutAll()
    } finally {
      user.value = null
      clearApiTokens()
      const cartStore = useCartStore()
      cartStore.resetLocalOnly()
    }
  }

  return {
    user,
    initialized,
    loading,
    isAuthenticated,
    isAdmin,
    initAuth,
    login,
    register,
    refreshUser,
    logout,
    logoutAllSessions,
    extractErrorMessage,
  }
})
