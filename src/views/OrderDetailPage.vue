<template>
  <div class="min-h-screen bg-white">
    <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <router-link
        to="/orders"
        class="inline-flex items-center text-sm font-bold text-gray-600 hover:text-black mb-6"
      >
        ← Back to My Purchases
      </router-link>

      <div v-if="loading" class="h-80 bg-gray-100 border-2 border-gray-200 animate-pulse" />

      <div v-else-if="errorMsg" class="border-2 border-red-300 bg-red-50 p-8 text-center">
        <p class="text-red-700 font-semibold mb-4">{{ errorMsg }}</p>
        <router-link to="/orders" class="bg-black text-white px-6 py-2.5 text-sm font-semibold">
          Return to Orders
        </router-link>
      </div>

      <div v-else-if="order" class="space-y-8">
        <!-- Summary Header -->
        <div class="border-2 border-black p-6 sm:p-8 bg-white">
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <p class="text-xs uppercase tracking-widest text-gray-500 font-bold mb-1">
                Order Details
              </p>
              <h1 class="text-2xl sm:text-3xl font-extrabold text-black">
                {{ order.order_number }}
              </h1>
              <p class="text-sm text-gray-500 mt-1">
                Created {{ formatDateTime(order.created_at) }}
              </p>
            </div>

            <div class="flex flex-wrap gap-2">
              <StatusBadge :value="order.status" :label="`Status: ${order.status}`" />
              <StatusBadge
                :value="order.payment_status"
                :label="`Payment: ${order.payment_status}`"
              />
            </div>
          </div>

          <!-- Actions Bar -->
          <div class="flex flex-wrap gap-3 pt-4 border-t-2 border-gray-100">
            <button
              v-if="canPay"
              type="button"
              :disabled="paying"
              class="bg-black text-white px-6 py-3 font-bold text-sm hover:bg-gray-800 disabled:opacity-50"
              @click="handlePayWithPayPal"
            >
              {{ paying ? 'Redirecting to PayPal Sandbox...' : 'Pay with PayPal Sandbox' }}
            </button>

            <button
              type="button"
              :disabled="reordering"
              class="border-2 border-black text-black px-5 py-2.5 font-bold text-sm hover:bg-gray-100 disabled:opacity-50"
              @click="handleReorder"
            >
              {{ reordering ? 'Adding...' : 'Reorder Items' }}
            </button>

            <button
              v-if="canCancel"
              type="button"
              class="border-2 border-red-600 text-red-600 px-5 py-2.5 font-bold text-sm hover:bg-red-600 hover:text-white transition-colors"
              @click="showCancelModal = true"
            >
              Cancel Order
            </button>
          </div>

          <div
            v-if="canPay && !paypalConfigured"
            class="mt-4 p-3.5 bg-amber-50 border border-amber-300 text-xs text-amber-900"
          >
            PayPal Sandbox credentials (<code>PAYPAL_CLIENT_ID</code> /
            <code>PAYPAL_CLIENT_SECRET</code>) are not yet set on the backend. Once configured in
            <code>backend/.env</code>, clicking <strong>Pay with PayPal Sandbox</strong> opens the
            live PayPal Sandbox checkout.
          </div>
        </div>

        <!-- Purchased Items Table -->
        <div class="border-2 border-gray-200 bg-white">
          <div class="px-6 py-4 border-b-2 border-gray-100">
            <h2 class="text-lg font-extrabold text-black">
              Items Purchased ({{ order.items_count }})
            </h2>
            <p class="text-xs text-gray-500">
              Prices shown are permanently locked at the moment of order creation.
            </p>
          </div>

          <div class="divide-y-2 divide-gray-100">
            <div
              v-for="item in order.items"
              :key="item.id"
              class="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div class="flex items-center gap-4">
                <img
                  :src="resolveImage(item.product_image_url)"
                  :alt="item.product_name"
                  class="w-16 h-16 object-cover bg-gray-100 flex-shrink-0"
                />
                <div>
                  <router-link
                    v-if="item.product_id"
                    :to="`/product/${item.product_id}`"
                    class="font-bold text-black hover:underline"
                  >
                    {{ item.product_name }}
                  </router-link>
                  <span v-else class="font-bold text-black">
                    {{ item.product_name }}
                    <span class="text-xs text-gray-400 font-normal">(archived item)</span>
                  </span>
                  <p class="text-sm text-gray-500">
                    ${{ Number(item.unit_price).toFixed(2) }} × {{ item.quantity }}
                  </p>
                </div>
              </div>

              <div class="text-right font-extrabold text-lg text-black">
                ${{ Number(item.subtotal).toFixed(2) }}
              </div>
            </div>
          </div>

          <div class="px-6 py-5 bg-gray-50 border-t-2 border-gray-200 flex justify-between items-center">
            <span class="text-base font-bold text-gray-700">Total ({{ order.currency }})</span>
            <span class="text-2xl font-extrabold text-black">
              ${{ Number(order.total_amount).toFixed(2) }}
            </span>
          </div>
        </div>

        <!-- Delivery & Payment Metadata -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="border-2 border-gray-200 p-6 bg-white">
            <h3 class="text-sm font-extrabold uppercase tracking-wider text-black mb-3">
              Delivery Information
            </h3>
            <p class="text-sm text-gray-700 whitespace-pre-line">
              {{ order.shipping_address || 'No shipping address specified.' }}
            </p>
            <p v-if="order.notes" class="text-xs text-gray-500 mt-3">
              Notes: {{ order.notes }}
            </p>
          </div>

          <div class="border-2 border-gray-200 p-6 bg-white">
            <h3 class="text-sm font-extrabold uppercase tracking-wider text-black mb-3">
              Payment Audit
            </h3>
            <p class="text-sm text-gray-700">
              Payment Status: <strong>{{ order.payment_status }}</strong>
            </p>
            <p v-if="order.paypal_order_id" class="text-xs text-gray-500 mt-1">
              PayPal Order ID: {{ order.paypal_order_id }}
            </p>
            <p v-if="order.paypal_capture_id" class="text-xs text-gray-500 mt-1">
              PayPal Capture ID: {{ order.paypal_capture_id }}
            </p>
            <p v-if="order.paid_at" class="text-xs text-green-700 font-semibold mt-2">
              Paid at: {{ formatDateTime(order.paid_at) }}
            </p>
          </div>
        </div>
      </div>
    </div>

    <ConfirmModal
      :open="showCancelModal"
      title="Cancel Order"
      message="Are you sure you want to cancel this order? Reserved product stock will be released."
      confirm-text="Cancel Order"
      danger
      :loading="cancelling"
      @cancel="showCancelModal = false"
      @confirm="confirmCancelOrder"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ordersAPI,
  paymentsAPI,
  extractErrorMessage,
  resolveImageUrl,
} from '@/services/api'
import { useCartStore } from '@/stores/cart'
import { useToastStore } from '@/stores/toast'
import StatusBadge from '@/components/StatusBadge.vue'
import ConfirmModal from '@/components/ConfirmModal.vue'

const FALLBACK_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#f3f4f6"/></svg>',
  )

const route = useRoute()
const router = useRouter()
const cartStore = useCartStore()
const toastStore = useToastStore()

const order = ref(null)
const loading = ref(true)
const errorMsg = ref('')
const paypalConfigured = ref(true)
const paying = ref(false)
const reordering = ref(false)
const showCancelModal = ref(false)
const cancelling = ref(false)

const canPay = computed(
  () =>
    order.value &&
    order.value.status !== 'CANCELLED' &&
    order.value.payment_status !== 'PAID' &&
    order.value.payment_status !== 'REFUNDED',
)

const canCancel = computed(
  () =>
    order.value &&
    order.value.status === 'PENDING' &&
    order.value.payment_status !== 'PAID',
)

function resolveImage(url) {
  return url ? resolveImageUrl(url) : FALLBACK_SVG
}

function formatDateTime(dateStr) {
  return new Date(dateStr).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

async function loadOrder() {
  loading.value = true
  errorMsg.value = ''
  try {
    const [orderResp, ppCfg] = await Promise.all([
      ordersAPI.getMyOrderDetail(Number(route.params.id)),
      paymentsAPI.getConfig().catch(() => ({ data: { configured: false } })),
    ])
    order.value = orderResp.data
    paypalConfigured.value = Boolean(ppCfg.data?.configured)
  } catch (err) {
    errorMsg.value = extractErrorMessage(err, 'Order not found')
  } finally {
    loading.value = false
  }
}

async function handlePayWithPayPal() {
  paying.value = true
  try {
    const resp = await paymentsAPI.createPayPalOrder(order.value.id)
    if (resp.data.approve_url) {
      window.location.href = resp.data.approve_url
      return
    }
    toastStore.error('PayPal approval link was not returned.')
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'Unable to start PayPal payment'))
  } finally {
    paying.value = false
  }
}

async function handleReorder() {
  reordering.value = true
  try {
    const resp = await ordersAPI.reorder(order.value.id)
    cartStore.applyServerCartSnapshot(resp.data.cart, resp.data.details)
    toastStore.success('Items added to your cart!')
    router.push('/cart')
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'Unable to reorder items'))
  } finally {
    reordering.value = false
  }
}

async function confirmCancelOrder() {
  cancelling.value = true
  try {
    const resp = await ordersAPI.cancelMyOrder(order.value.id)
    order.value = resp.data
    showCancelModal.value = false
    toastStore.info('Order cancelled.')
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'Could not cancel order'))
  } finally {
    cancelling.value = false
  }
}

onMounted(loadOrder)
</script>
