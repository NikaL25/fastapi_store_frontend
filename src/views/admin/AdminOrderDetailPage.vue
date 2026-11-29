<template>
  <div class="space-y-8">
    <router-link
      to="/admin/orders"
      class="inline-flex items-center text-sm font-bold text-gray-700 hover:text-black"
    >
      ← Back to Orders
    </router-link>

    <div v-if="loading" class="h-72 bg-white border-2 border-gray-200 animate-pulse" />

    <template v-else-if="order">
      <!-- Header & Fulfillment Status Control -->
      <div class="bg-white border-2 border-black p-6 sm:p-8 space-y-6">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p class="text-xs font-bold uppercase tracking-widest text-gray-500">
              CRM Order Management
            </p>
            <h2 class="text-2xl sm:text-3xl font-extrabold text-black">
              {{ order.order_number }}
            </h2>
            <p class="text-xs text-gray-500 mt-1">
              Placed on {{ formatDateTime(order.created_at) }}
            </p>
          </div>

          <div class="flex flex-wrap gap-2">
            <StatusBadge :value="order.status" :label="`Fulfillment: ${order.status}`" />
            <StatusBadge :value="order.payment_status" :label="`PayPal: ${order.payment_status}`" />
          </div>
        </div>

        <!-- Status Management Form -->
        <div class="border-t-2 border-gray-100 pt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div class="space-y-1.5">
            <label class="block text-xs font-bold uppercase tracking-wider text-black">
              Update Order Fulfillment Status
            </label>
            <div class="flex flex-wrap items-center gap-3">
              <select
                v-model="selectedStatus"
                :disabled="order.status === 'CANCELLED' || updatingStatus"
                class="border-2 border-gray-200 focus:border-black outline-none px-4 py-2.5 text-sm bg-white font-semibold"
              >
                <option value="PENDING">PENDING</option>
                <option value="PROCESSING">PROCESSING</option>
                <option value="COMPLETED" :disabled="order.payment_status !== 'PAID'">
                  COMPLETED {{ order.payment_status !== 'PAID' ? '(Requires PAID)' : '' }}
                </option>
                <option value="CANCELLED">CANCELLED</option>
              </select>

              <button
                type="button"
                :disabled="
                  updatingStatus ||
                  selectedStatus === order.status ||
                  order.status === 'CANCELLED'
                "
                class="bg-black text-white px-5 py-2.5 text-sm font-bold hover:bg-gray-800 disabled:opacity-50"
                @click="handleUpdateStatus"
              >
                {{ updatingStatus ? 'Updating...' : 'Save Status' }}
              </button>
            </div>
            <p class="text-xs text-gray-500">
              Note: Payment status (<code>PAID</code>) is set strictly after verified PayPal Sandbox
              capture or signed webhook, never manually.
            </p>
          </div>
        </div>
      </div>

      <!-- Buyer & Payment Info -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="bg-white border-2 border-gray-200 p-6">
          <h3 class="text-xs font-extrabold uppercase tracking-wider text-gray-500 mb-3">
            Customer Information
          </h3>
          <template v-if="order.user">
            <router-link
              :to="`/admin/users/${order.user.id}`"
              class="text-lg font-extrabold text-black hover:underline"
            >
              {{ order.user.full_name }}
            </router-link>
            <p class="text-sm text-gray-600">{{ order.user.email }}</p>
          </template>
          <p class="text-sm text-gray-700 mt-4 whitespace-pre-line">
            <strong>Address:</strong> {{ order.shipping_address || 'Not provided' }}
          </p>
          <p v-if="order.notes" class="text-xs text-gray-500 mt-2">
            <strong>Notes:</strong> {{ order.notes }}
          </p>
        </div>

        <div class="bg-white border-2 border-gray-200 p-6">
          <h3 class="text-xs font-extrabold uppercase tracking-wider text-gray-500 mb-3">
            PayPal Transaction Details
          </h3>
          <p class="text-sm text-gray-800">
            Payment Status: <strong>{{ order.payment_status }}</strong>
          </p>
          <p class="text-xs text-gray-500 mt-1">
            PayPal Order ID: {{ order.paypal_order_id || 'Not initiated' }}
          </p>
          <p class="text-xs text-gray-500 mt-1">
            PayPal Capture ID: {{ order.paypal_capture_id || '—' }}
          </p>
          <p v-if="order.paid_at" class="text-xs text-green-700 font-semibold mt-2">
            Verified Paid At: {{ formatDateTime(order.paid_at) }}
          </p>
        </div>
      </div>

      <!-- Order Line Items -->
      <div class="bg-white border-2 border-gray-200">
        <div class="px-6 py-4 border-b-2 border-gray-100">
          <h3 class="text-lg font-extrabold text-black">Order Line Items ({{ order.items_count }})</h3>
        </div>
        <div class="divide-y divide-gray-100">
          <div
            v-for="item in order.items"
            :key="item.id"
            class="p-6 flex items-center justify-between gap-4"
          >
            <div>
              <p class="font-bold text-black">{{ item.product_name }}</p>
              <p class="text-xs text-gray-500">
                Snapshot unit price: ${{ Number(item.unit_price).toFixed(2) }} × {{ item.quantity }}
              </p>
            </div>
            <p class="font-extrabold text-black">
              ${{ Number(item.subtotal).toFixed(2) }}
            </p>
          </div>
        </div>
        <div class="px-6 py-4 bg-gray-50 border-t-2 border-gray-200 flex justify-between items-center">
          <span class="font-bold text-gray-700">Order Total ({{ order.currency }})</span>
          <span class="text-2xl font-extrabold text-black">
            ${{ Number(order.total_amount).toFixed(2) }}
          </span>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { adminAPI, extractErrorMessage } from '@/services/api'
import { useToastStore } from '@/stores/toast'
import StatusBadge from '@/components/StatusBadge.vue'

const route = useRoute()
const toastStore = useToastStore()

const order = ref(null)
const selectedStatus = ref('PENDING')
const loading = ref(true)
const updatingStatus = ref(false)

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
  try {
    const resp = await adminAPI.getOrderDetail(Number(route.params.id))
    order.value = resp.data
    selectedStatus.value = resp.data.status
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'Order not found'))
  } finally {
    loading.value = false
  }
}

async function handleUpdateStatus() {
  updatingStatus.value = true
  try {
    const resp = await adminAPI.updateOrderStatus(order.value.id, selectedStatus.value)
    order.value = resp.data
    selectedStatus.value = resp.data.status
    toastStore.success(`Order status updated to ${resp.data.status}`)
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'Failed to update status'))
    selectedStatus.value = order.value.status
  } finally {
    updatingStatus.value = false
  }
}

onMounted(loadOrder)
</script>
