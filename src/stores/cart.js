import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { cartAPI, extractErrorMessage } from '@/services/api'
import { useToastStore } from './toast'

const CART_STORAGE_KEY = 'shopping_cart'

export const useCartStore = defineStore('cart', () => {
  const cartItems = ref({})
  const cartDetails = ref(null)
  const loading = ref(false)

  const itemsCount = computed(() => {
    return Object.values(cartItems.value).reduce((sum, qty) => sum + Number(qty || 0), 0)
  })

  const totalPrice = computed(() => {
    return Number(cartDetails.value?.total || 0)
  })

  const hasItems = computed(() => {
    return Object.keys(cartItems.value).length > 0
  })

  function initCart() {
    const savedCart = localStorage.getItem(CART_STORAGE_KEY)
    if (savedCart) {
      try {
        const parsed = JSON.parse(savedCart)
        cartItems.value = parsed && typeof parsed === 'object' ? parsed : {}
      } catch {
        cartItems.value = {}
      }
    }
  }

  function saveCart() {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems.value))
  }

  async function loadAuthenticatedCart() {
    try {
      const resp = await cartAPI.getMyCart()
      cartItems.value = resp.data.cart || {}
      cartDetails.value = resp.data.details || { items: [], total: 0, items_count: 0 }
      saveCart()
    } catch {
      // Fallback to local cart if offline
    }
  }

  async function syncGuestCartToServer() {
    try {
      const resp = await cartAPI.syncCart(cartItems.value)
      cartItems.value = resp.data.cart || {}
      cartDetails.value = resp.data.details || { items: [], total: 0, items_count: 0 }
      saveCart()
    } catch {
      // Keep local state if sync fails
    }
  }

  async function addToCart(productId, quantity = 1) {
    const toast = useToastStore()
    try {
      const response = await cartAPI.addItem(
        { product_id: productId, quantity },
        cartItems.value,
      )
      cartItems.value = response.data.cart
      saveCart()
      await fetchCartDetails()
      return true
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not add product to cart'))
      return false
    }
  }

  async function fetchCartDetails() {
    if (!hasItems.value) {
      cartDetails.value = { items: [], total: 0, items_count: 0 }
      return
    }

    loading.value = true
    try {
      const response = await cartAPI.getCart(cartItems.value)
      cartDetails.value = response.data
      // Prune deleted/missing items from cartItems map if backend filtered them out
      const validIds = new Set((response.data.items || []).map((i) => String(i.product_id)))
      const cleaned = {}
      for (const [k, v] of Object.entries(cartItems.value)) {
        if (validIds.has(String(k))) {
          cleaned[k] = v
        }
      }
      cartItems.value = cleaned
      saveCart()
    } catch (err) {
      console.error('Error fetching cart details:', err)
    } finally {
      loading.value = false
    }
  }

  async function updateQuantity(productId, quantity) {
    if (quantity <= 0) {
      return removeFromCart(productId)
    }
    const toast = useToastStore()
    try {
      const response = await cartAPI.updateItem(
        { product_id: productId, quantity },
        cartItems.value,
      )
      cartItems.value = response.data.cart
      saveCart()
      await fetchCartDetails()
      return true
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Unable to update item quantity'))
      return false
    }
  }

  async function removeFromCart(productId) {
    const toast = useToastStore()
    try {
      const response = await cartAPI.removeItem(productId, cartItems.value)
      cartItems.value = response.data.cart
      saveCart()
      await fetchCartDetails()
      return true
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Unable to remove item from cart'))
      return false
    }
  }

  async function clearCart(isAuthenticated = false) {
    if (isAuthenticated) {
      try {
        await cartAPI.clearMyCart()
      } catch {
        // Ignore and still clear locally
      }
    }
    resetLocalOnly()
  }

  function resetLocalOnly() {
    cartItems.value = {}
    cartDetails.value = { items: [], total: 0, items_count: 0 }
    localStorage.removeItem(CART_STORAGE_KEY)
  }

  function applyServerCartSnapshot(cartMap, details) {
    cartItems.value = cartMap || {}
    cartDetails.value = details || { items: [], total: 0, items_count: 0 }
    saveCart()
  }

  return {
    cartItems,
    cartDetails,
    loading,
    itemsCount,
    totalPrice,
    hasItems,
    initCart,
    loadAuthenticatedCart,
    syncGuestCartToServer,
    addToCart,
    fetchCartDetails,
    updateQuantity,
    removeFromCart,
    clearCart,
    resetLocalOnly,
    applyServerCartSnapshot,
  }
})
