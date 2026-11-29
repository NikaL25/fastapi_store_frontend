<template>
  <div class="min-h-screen bg-white">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div class="mb-10">
        <h1 class="text-3xl sm:text-4xl font-extrabold text-black mb-2">Shopping Cart</h1>
        <p class="text-lg text-gray-500">Review your items and proceed to PayPal checkout</p>
      </div>

      <!-- Loading -->
      <div v-if="cartStore.loading" class="text-center py-16">
        <div class="inline-block animate-spin rounded-full h-12 w-12 border-b-4 border-black"></div>
        <p class="mt-4 text-gray-500">Calculating cart totals...</p>
      </div>

      <!-- Empty Cart -->
      <div v-else-if="!cartStore.hasItems" class="text-center py-16 border-2 border-gray-100">
        <h2 class="text-2xl font-bold text-black mb-3">Your cart is empty</h2>
        <p class="text-gray-500 mb-8">Browse our catalog and add items to your cart.</p>
        <router-link
          to="/"
          class="inline-block bg-black text-white py-3 px-8 font-semibold hover:bg-gray-900 transition-colors"
        >
          Continue Shopping
        </router-link>
      </div>

      <!-- Cart Content -->
      <div v-else class="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div class="lg:col-span-2 space-y-4">
          <CartItem
            v-for="item in cartStore.cartDetails?.items"
            :key="item.product_id"
            :item="item"
          />
        </div>

        <!-- Order Summary & Checkout -->
        <div class="lg:col-span-1">
          <div class="bg-white border-2 border-black p-6 sm:p-8 sticky top-24">
            <h2 class="text-2xl font-extrabold text-black mb-6">Order Summary</h2>

            <div class="space-y-4 mb-6">
              <div class="flex justify-between text-gray-600">
                <span>Items ({{ cartStore.cartDetails?.items_count || 0 }})</span>
                <span>${{ cartStore.totalPrice.toFixed(2) }}</span>
              </div>
              <div class="flex justify-between text-gray-600">
                <span>Shipping</span>
                <span class="text-green-600 font-semibold">Free</span>
              </div>
              <div class="border-t-2 border-gray-200 pt-4 flex justify-between text-xl font-extrabold text-black">
                <span>Total (USD)</span>
                <span>${{ cartStore.totalPrice.toFixed(2) }}</span>
              </div>
            </div>

            <div v-if="authStore.isAuthenticated" class="space-y-4 mb-6">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                  Delivery Address (optional)
                </label>
                <textarea
                  v-model="shippingAddress"
                  rows="2"
                  maxlength="500"
                  placeholder="Street, City, Country, Postal Code"
                  class="w-full border-2 border-gray-200 focus:border-black outline-none p-2.5 text-sm"
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                  Order Notes (optional)
                </label>
                <input
                  v-model="orderNotes"
                  type="text"
                  maxlength="300"
                  placeholder="Delivery instructions..."
                  class="w-full border-2 border-gray-200 focus:border-black outline-none p-2.5 text-sm"
                />
              </div>
            </div>
            <div v-else class="mb-6 p-3.5 bg-gray-50 border border-gray-200 text-sm text-gray-700">
              Please sign in or create an account to place your order and pay securely via PayPal.
            </div>

            <button
              type="button"
              :disabled="submittingOrder"
              class="w-full bg-black text-white py-4 px-6 text-base font-bold hover:bg-gray-900 transition-colors disabled:opacity-50 mb-3"
              @click="handleCheckout"
            >
              {{
                !authStore.isAuthenticated
                  ? 'Sign In to Checkout'
                  : submittingOrder
                    ? 'Creating Order & Connecting PayPal...'
                    : 'Place Order & Pay with PayPal'
              }}
            </button>

            <router-link
              to="/"
              class="block w-full bg-gray-100 text-black py-3.5 px-6 font-semibold hover:bg-gray-200 transition-colors text-center text-sm"
            >
              Continue Shopping
            </router-link>

            <button
              type="button"
              class="w-full mt-5 text-sm text-red-600 hover:text-red-700 transition-colors font-semibold"
              @click="showClearModal = true"
            >
              Clear Cart
            </button>
          </div>
        </div>
      </div>
    </div>

    <ConfirmModal
      :open="showClearModal"
      title="Clear Shopping Cart"
      message="Are you sure you want to remove all items from your cart?"
      confirm-text="Clear Cart"
      danger
      @cancel="showClearModal = false"
      @confirm="confirmClearCart"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useCartStore } from '@/stores/cart'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { ordersAPI, paymentsAPI, extractErrorMessage } from '@/services/api'
import CartItem from '@/components/CartItem.vue'
import ConfirmModal from '@/components/ConfirmModal.vue'

const router = useRouter()
const cartStore = useCartStore()
const authStore = useAuthStore()
const toastStore = useToastStore()

const shippingAddress = ref('')
const orderNotes = ref('')
const submittingOrder = ref(false)
const showClearModal = ref(false)
const checkoutIdempotencyKey = ref(crypto.randomUUID())

async function handleCheckout() {
  if (!authStore.isAuthenticated) {
    router.push({ name: 'login', query: { redirect: '/cart' } })
    return
  }

  const itemsPayload = (cartStore.cartDetails?.items || []).map((i) => ({
    product_id: i.product_id,
    quantity: i.quantity,
  }))
  if (itemsPayload.length === 0) {
    toastStore.error('Your cart is empty.')
    return
  }

  submittingOrder.value = true
  try {
    const orderResp = await ordersAPI.createOrder(
      {
        items: itemsPayload,
        shipping_address: shippingAddress.value,
        notes: orderNotes.value,
      },
      checkoutIdempotencyKey.value,
    )
    const createdOrder = orderResp.data
    cartStore.resetLocalOnly()
    checkoutIdempotencyKey.value = crypto.randomUUID()

    // Initiate PayPal Sandbox Checkout immediately if configured
    try {
      const ppResp = await paymentsAPI.createPayPalOrder(createdOrder.id)
      if (ppResp.data.approve_url) {
        window.location.href = ppResp.data.approve_url
        return
      }
    } catch (ppErr) {
      toastStore.info(
        extractErrorMessage(
          ppErr,
          'Order created! Complete PayPal payment on the order details page.',
        ),
      )
    }

    router.push(`/orders/${createdOrder.id}`)
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'Failed to create order'))
  } finally {
    submittingOrder.value = false
  }
}

async function confirmClearCart() {
  showClearModal.value = false
  await cartStore.clearCart(authStore.isAuthenticated)
  toastStore.info('Cart cleared.')
}

onMounted(async () => {
  await cartStore.fetchCartDetails()
})
</script>
