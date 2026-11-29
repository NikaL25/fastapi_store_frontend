import axios from 'axios'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '')

let inMemoryAccessToken = null
let inMemoryCsrfToken = null
let sessionExpiredHandler = null

export function setApiTokens({ accessToken, csrfToken }) {
  if (accessToken !== undefined) inMemoryAccessToken = accessToken
  if (csrfToken !== undefined) inMemoryCsrfToken = csrfToken
}

export function clearApiTokens() {
  inMemoryAccessToken = null
  inMemoryCsrfToken = null
}

export function onSessionExpired(callback) {
  sessionExpiredHandler = callback
}

export function getCookieValue(name) {
  if (typeof document === 'undefined') return null
  const match = document.cookie.match(new RegExp('(^|;\\s*)' + name + '=([^;]*)'))
  return match ? decodeURIComponent(match[2]) : null
}

export function resolveImageUrl(imageUrl) {
  if (!imageUrl) return ''
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://') || imageUrl.startsWith('data:')) {
    return imageUrl
  }
  if (imageUrl.startsWith('/static/') && API_BASE_URL.startsWith('http')) {
    const origin = API_BASE_URL.replace(/\/api$/, '')
    return `${origin}${imageUrl}`
  }
  return imageUrl
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  if (inMemoryAccessToken && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${inMemoryAccessToken}`
  }
  const method = (config.method || 'get').toUpperCase()
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const csrf = getCookieValue('shop_csrf_token') || inMemoryCsrfToken
    if (csrf) {
      config.headers['X-CSRF-Token'] = csrf
    }
  }
  return config
})

let refreshPromise = null

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    const statusCode = error.response?.status
    const url = originalRequest?.url || ''

    const isAuthEndpoint =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/refresh') ||
      url.includes('/auth/logout')

    if (statusCode === 401 && originalRequest && !originalRequest._retry && !isAuthEndpoint) {
      originalRequest._retry = true
      try {
        if (!refreshPromise) {
          const csrf = getCookieValue('shop_csrf_token') || inMemoryCsrfToken
          refreshPromise = axios
            .post(
              `${API_BASE_URL}/auth/refresh`,
              {},
              {
                withCredentials: true,
                headers: csrf ? { 'X-CSRF-Token': csrf } : {},
              },
            )
            .finally(() => {
              refreshPromise = null
            })
        }
        const refreshResp = await refreshPromise
        const { access_token, csrf_token } = refreshResp.data
        setApiTokens({ accessToken: access_token, csrfToken: csrf_token })
        originalRequest.headers.Authorization = `Bearer ${access_token}`
        return apiClient(originalRequest)
      } catch (refreshErr) {
        clearApiTokens()
        if (sessionExpiredHandler) {
          sessionExpiredHandler()
        }
        return Promise.reject(refreshErr)
      }
    }

    return Promise.reject(error)
  },
)

export function extractErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  const data = err?.response?.data
  if (typeof data?.detail === 'string') return data.detail
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors.map((e) => e.message).join(' ')
  }
  return err?.message || fallback
}

export const authAPI = {
  register(payload) {
    return apiClient.post('/auth/register', payload)
  },
  login(payload) {
    return apiClient.post('/auth/login', payload)
  },
  refresh() {
    return apiClient.post('/auth/refresh', {})
  },
  logout() {
    return apiClient.post('/auth/logout')
  },
  logoutAll() {
    return apiClient.post('/auth/logout-all')
  },
  me() {
    return apiClient.get('/auth/me')
  },
  listSessions() {
    return apiClient.get('/auth/sessions')
  },
  revokeSession(sessionId) {
    return apiClient.delete(`/auth/sessions/${sessionId}`)
  },
  verifyEmail(token) {
    return apiClient.post('/auth/verify-email', { token })
  },
}

export const profileAPI = {
  getSummary() {
    return apiClient.get('/profile')
  },
  updateProfile(payload) {
    return apiClient.put('/profile', payload)
  },
  requestEmailChange(payload) {
    return apiClient.post('/profile/change-email', payload)
  },
  changePassword(payload) {
    return apiClient.post('/profile/change-password', payload)
  },
}

export const productsAPI = {
  getAll(params = {}) {
    return apiClient.get('/products', { params })
  },
  getById(id) {
    return apiClient.get(`/products/${id}`)
  },
  getByCategory(categoryId) {
    return apiClient.get(`/products/category/${categoryId}`)
  },
}

export const categoriesAPI = {
  getAll() {
    return apiClient.get('/categories')
  },
  getById(id) {
    return apiClient.get(`/categories/${id}`)
  },
}

export const cartAPI = {
  getMyCart() {
    return apiClient.get('/cart/me')
  },
  syncCart(cartData) {
    return apiClient.post('/cart/sync', { cart: cartData })
  },
  clearMyCart() {
    return apiClient.delete('/cart/clear')
  },
  addItem(item, cartData) {
    return apiClient.post('/cart/add', {
      product_id: item.product_id,
      quantity: item.quantity,
      cart: cartData,
    })
  },
  getCart(cartData) {
    return apiClient.post('/cart', cartData)
  },
  updateItem(item, cartData) {
    return apiClient.put('/cart/update', {
      product_id: item.product_id,
      quantity: item.quantity,
      cart: cartData,
    })
  },
  removeItem(productId, cartData) {
    return apiClient.delete(`/cart/remove/${productId}`, {
      data: { cart: cartData },
    })
  },
}

export const ordersAPI = {
  createOrder(payload, idempotencyKey) {
    return apiClient.post('/orders', payload, {
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {},
    })
  },
  getMyOrders(params = {}) {
    return apiClient.get('/orders/my', { params })
  },
  getMyOrderDetail(orderId) {
    return apiClient.get(`/orders/my/${orderId}`)
  },
  cancelMyOrder(orderId) {
    return apiClient.post(`/orders/my/${orderId}/cancel`)
  },
  reorder(orderId) {
    return apiClient.post(`/orders/my/${orderId}/reorder`)
  },
}

export const paymentsAPI = {
  getConfig() {
    return apiClient.get('/payments/paypal/config')
  },
  createPayPalOrder(orderId) {
    return apiClient.post(`/payments/paypal/create-order/${orderId}`)
  },
  capturePayPalOrder(orderId, paypalOrderId = null) {
    return apiClient.post(`/payments/paypal/capture/${orderId}`, {
      paypal_order_id: paypalOrderId,
    })
  },
  cancelPayPalOrder(orderId) {
    return apiClient.post(`/payments/paypal/cancel/${orderId}`)
  },
}

export const adminAPI = {
  getDashboard() {
    return apiClient.get('/admin/dashboard')
  },
  getUsers(params = {}) {
    return apiClient.get('/admin/users', { params })
  },
  getUserDetail(userId) {
    return apiClient.get(`/admin/users/${userId}`)
  },
  deleteUser(userId) {
    return apiClient.delete(`/admin/users/${userId}`)
  },
  getProducts(params = {}) {
    return apiClient.get('/admin/products', { params })
  },
  getProduct(productId) {
    return apiClient.get(`/admin/products/${productId}`)
  },
  createProduct(payload) {
    return apiClient.post('/admin/products', payload)
  },
  updateProduct(productId, payload) {
    return apiClient.put(`/admin/products/${productId}`, payload)
  },
  deleteProduct(productId) {
    return apiClient.delete(`/admin/products/${productId}`)
  },
  uploadImage(file) {
    const formData = new FormData()
    formData.append('file', file)
    return apiClient.post('/admin/uploads/image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  createCategory(payload) {
    return apiClient.post('/admin/categories', payload)
  },
  updateCategory(categoryId, payload) {
    return apiClient.put(`/admin/categories/${categoryId}`, payload)
  },
  deleteCategory(categoryId) {
    return apiClient.delete(`/admin/categories/${categoryId}`)
  },
  getOrders(params = {}) {
    return apiClient.get('/admin/orders', { params })
  },
  getOrderDetail(orderId) {
    return apiClient.get(`/admin/orders/${orderId}`)
  },
  updateOrderStatus(orderId, status) {
    return apiClient.patch(`/admin/orders/${orderId}/status`, { status })
  },
}

export default apiClient
