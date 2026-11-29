import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'

import ProductCard from '@/components/ProductCard.vue'
import Header from '@/components/Header.vue'
import LoginPage from '@/views/LoginPage.vue'
import RegisterPage from '@/views/RegisterPage.vue'
import { routes } from '@/router/index.js'
import { useAuthStore } from '@/stores/auth'
import { useCartStore } from '@/stores/cart'
import * as apiModule from '@/services/api'

function makeTestRouter() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes,
  })

  router.beforeEach(async (to) => {
    const authStore = useAuthStore()
    if (to.meta.guestOnly && authStore.isAuthenticated) {
      return authStore.isAdmin ? { path: '/admin' } : { path: '/' }
    }
    if (to.meta.requiresAuth && !authStore.isAuthenticated) {
      return { name: 'login', query: { redirect: to.fullPath } }
    }
    if (to.meta.requiresAdmin && !authStore.isAdmin) {
      return { path: '/' }
    }
    return true
  })

  return router
}

describe('FastAPI Shop Frontend Suite', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('renders ProductCard accurately and disables button when out of stock', async () => {
    const router = makeTestRouter()
    const inStockWrapper = mount(ProductCard, {
      global: { plugins: [router] },
      props: {
        product: {
          id: 1,
          name: 'Wireless Headphones',
          price: 299.99,
          stock: 10,
          is_available: true,
          category: { name: 'Electronics' },
        },
      },
    })

    expect(inStockWrapper.text()).toContain('Wireless Headphones')
    expect(inStockWrapper.text()).toContain('$299.99')
    expect(inStockWrapper.find('button').attributes('disabled')).toBeUndefined()

    const outOfStockWrapper = mount(ProductCard, {
      global: { plugins: [router] },
      props: {
        product: {
          id: 2,
          name: 'Sold Out Item',
          price: 49.99,
          stock: 0,
          is_available: true,
          category: { name: 'Electronics' },
        },
      },
    })

    expect(outOfStockWrapper.text()).toContain('Out of Stock')
    expect(outOfStockWrapper.find('button').attributes('disabled')).toBeDefined()
  })

  it('shows Admin CRM navigation link strictly for ADMIN role', async () => {
    const router = makeTestRouter()
    const authStore = useAuthStore()
    authStore.initialized = true

    // Guest state
    const guestHeader = mount(Header, { global: { plugins: [router] } })
    expect(guestHeader.text()).toContain('Sign In')
    expect(guestHeader.text()).not.toContain('Admin CRM')

    // Regular USER state
    authStore.user = { id: 2, full_name: 'Regular Customer', email: 'u@shop.com', role: 'USER' }
    await flushPromises()
    expect(guestHeader.text()).toContain('My Purchases')
    expect(guestHeader.text()).not.toContain('Admin CRM')

    // Single ADMIN state
    authStore.user = { id: 1, full_name: 'Store Admin', email: 'a@shop.com', role: 'ADMIN' }
    await flushPromises()
    expect(guestHeader.text()).toContain('Admin CRM')
  })

  it('protects authenticated and admin routes via Vue Router guards', async () => {
    const router = makeTestRouter()
    const authStore = useAuthStore()
    authStore.initialized = true
    authStore.user = null

    // Unauthenticated user visiting /profile is redirected to /login?redirect=/profile
    await router.push('/profile')
    await router.isReady()
    expect(router.currentRoute.value.name).toBe('login')
    expect(router.currentRoute.value.query.redirect).toBe('/profile')

    // Regular USER visiting /admin is redirected back to /
    authStore.user = { id: 5, full_name: 'User', email: 'u@shop.com', role: 'USER' }
    await router.push('/admin')
    expect(router.currentRoute.value.path).toBe('/')

    // ADMIN visiting /admin is permitted
    authStore.user = { id: 1, full_name: 'Admin', email: 'a@shop.com', role: 'ADMIN' }
    await router.push('/admin')
    expect(router.currentRoute.value.path).toBe('/admin')
  })

  it('validates password confirmation mismatch on RegisterPage before calling API', async () => {
    const router = makeTestRouter()
    const regSpy = vi.spyOn(apiModule.authAPI, 'register')

    const wrapper = mount(RegisterPage, {
      global: { plugins: [router] },
    })

    await wrapper.find('#reg-name').setValue('Alice Example')
    await wrapper.find('#reg-email').setValue('alice@shop-demo.com')
    await wrapper.find('#reg-password').setValue('ValidPass123!')
    await wrapper.find('#reg-confirm').setValue('DifferentPass123!')
    await wrapper.find('form').trigger('submit.prevent')

    expect(wrapper.text()).toContain('Passwords do not match.')
    expect(regSpy).not.toHaveBeenCalled()
  })

  it('authenticates via LoginPage and syncs guest cart items', async () => {
    const router = makeTestRouter()
    const cartStore = useCartStore()
    cartStore.cartItems = { 1: 2 }

    vi.spyOn(apiModule.authAPI, 'login').mockResolvedValue({
      data: {
        user: { id: 10, email: 'buyer@shop-demo.com', full_name: 'Buyer One', role: 'USER' },
        access_token: 'jwt-access-123',
        csrf_token: 'csrf-123',
      },
    })
    const syncSpy = vi.spyOn(apiModule.cartAPI, 'syncCart').mockResolvedValue({
      data: {
        cart: { 1: 2 },
        details: { items: [], total: 599.98, items_count: 2 },
      },
    })

    const wrapper = mount(LoginPage, {
      global: { plugins: [router] },
    })

    await wrapper.find('#login-email').setValue('buyer@shop-demo.com')
    await wrapper.find('#login-password').setValue('BuyerPass123!')
    await wrapper.find('form').trigger('submit.prevent')
    await flushPromises()

    const authStore = useAuthStore()
    expect(authStore.isAuthenticated).toBe(true)
    expect(syncSpy).toHaveBeenCalledWith({ 1: 2 })
  })
})
