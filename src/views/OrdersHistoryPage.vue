<template>
  <div class="min-h-screen bg-white">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10">
        <div>
          <p class="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1">
            Order History
          </p>
          <h1 class="text-3xl sm:text-4xl font-extrabold text-black">My Purchases</h1>
        </div>
        <router-link
          to="/profile"
          class="text-sm font-bold text-gray-700 hover:text-black underline"
        >
          ← Back to Profile
        </router-link>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="space-y-4">
        <div
          v-for="n in 3"
          :key="n"
          class="h-36 bg-gray-100 border-2 border-gray-200 animate-pulse"
        />
      </div>

      <!-- Empty State -->
      <div v-else-if="orders.length === 0" class="border-2 border-gray-200 p-16 text-center">
        <h2 class="text-2xl font-bold text-black mb-2">No purchases yet</h2>
        <p class="text-gray-500 mb-6">When you place orders, they will appear here permanently.</p>
        <router-link
          to="/"
          class="inline-block bg-black text-white px-8 py-3 font-semibold hover:bg-gray-800"
        >
          Explore Catalog
        </router-link>
      </div>

      <!-- Orders List -->
      <div v-else class="space-y-6">
        <div
          v-for="order in orders"
          :key="order.id"
          class="border-2 border-gray-200 hover:border-black transition-colors bg-white p-6"
        >
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b-2 border-gray-100">
            <div>
              <div class="flex flex-wrap items-center gap-3">
                <router-link
                  :to="`/orders/${order.id}`"
                  class="text-lg font-extrabold text-black hover:underline"
                >
                  {{ order.order_number }}
                </router-link>
                <StatusBadge :value="order.status" :label="`Order: ${order.status}`" />
                <StatusBadge :value="order.payment_status" :label="`Payment: ${order.payment_status}`" />
              </div>
              <p class="text-xs text-gray-500 mt-1">
                Placed on {{ formatDateTime(order.created_at) }} · {{ order.items_count }}
                {{ order.items_count === 1 ? 'item' : 'items' }}
              </p>
            </div>

            <div class="flex items-center gap-4">
              <span class="text-2xl font-extrabold text-black">
                ${{ Number(order.total_amount).toFixed(2) }}
              </span>
              <router-link
                :to="`/orders/${order.id}`"
                class="bg-black text-white px-4 py-2 text-sm font-semibold hover:bg-gray-800"
              >
                Details
              </router-link>
            </div>
          </div>

          <!-- Order Items Preview -->
          <div class="pt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div
              v-for="item in order.items"
              :key="item.id"
              class="flex items-center gap-3 bg-gray-50 p-3 border border-gray-100"
            >
              <img
                :src="resolveImage(item.product_image_url)"
                :alt="item.product_name"
                class="w-14 h-14 object-cover bg-white flex-shrink-0"
              />
              <div class="min-w-0">
                <p class="text-sm font-bold text-black truncate">{{ item.product_name }}</p>
                <p class="text-xs text-gray-600">
                  {{ item.quantity }} × ${{ Number(item.unit_price).toFixed(2) }}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ordersAPI, extractErrorMessage, resolveImageUrl } from '@/services/api'
import { useToastStore } from '@/stores/toast'
import StatusBadge from '@/components/StatusBadge.vue'

const FALLBACK_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#f3f4f6"/></svg>',
  )

const toastStore = useToastStore()
const orders = ref([])
const loading = ref(true)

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

onMounted(async () => {
  try {
    const resp = await ordersAPI.getMyOrders({ page_size: 50 })
    orders.value = resp.data.orders
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'Failed to load purchase history'))
  } finally {
    loading.value = false
  }
})
</script>
