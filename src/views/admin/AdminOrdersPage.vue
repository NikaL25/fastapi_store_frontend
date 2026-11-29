<template>
  <div class="space-y-6">
    <!-- Filters -->
    <div class="bg-white border-2 border-gray-200 p-5 flex flex-col lg:flex-row gap-4 lg:items-center justify-between">
      <div class="flex flex-col sm:flex-row gap-3 flex-grow">
        <input
          v-model.trim="search"
          type="search"
          placeholder="Order # or customer email..."
          class="border-2 border-gray-200 focus:border-black outline-none px-4 py-2 text-sm w-full sm:w-64"
          @keyup.enter="loadOrders"
        />
        <select
          v-model="statusFilter"
          class="border-2 border-gray-200 focus:border-black outline-none px-4 py-2 text-sm bg-white"
          @change="loadOrders"
        >
          <option value="">All Order Statuses</option>
          <option value="PENDING">PENDING</option>
          <option value="PROCESSING">PROCESSING</option>
          <option value="COMPLETED">COMPLETED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>
        <select
          v-model="paymentFilter"
          class="border-2 border-gray-200 focus:border-black outline-none px-4 py-2 text-sm bg-white"
          @change="loadOrders"
        >
          <option value="">All Payment Statuses</option>
          <option value="PENDING">Payment: PENDING</option>
          <option value="PAID">Payment: PAID</option>
          <option value="FAILED">Payment: FAILED</option>
          <option value="CANCELLED">Payment: CANCELLED</option>
        </select>
      </div>

      <button
        type="button"
        class="bg-black text-white px-5 py-2 text-sm font-bold hover:bg-gray-800"
        @click="loadOrders"
      >
        Apply Filters
      </button>
    </div>

    <!-- Orders Table -->
    <div class="bg-white border-2 border-gray-200 overflow-x-auto">
      <div v-if="loading" class="p-12 text-center text-gray-500">Loading orders...</div>
      <div v-else-if="orders.length === 0" class="p-12 text-center text-gray-500">
        No orders found.
      </div>
      <table v-else class="w-full text-left border-collapse">
        <thead>
          <tr class="border-b-2 border-gray-200 bg-gray-50 text-xs font-extrabold uppercase tracking-wider text-gray-600">
            <th class="py-3.5 px-4">Order #</th>
            <th class="py-3.5 px-4">Customer</th>
            <th class="py-3.5 px-4">Items</th>
            <th class="py-3.5 px-4">Total</th>
            <th class="py-3.5 px-4">Order Status</th>
            <th class="py-3.5 px-4">PayPal Payment</th>
            <th class="py-3.5 px-4">Created</th>
            <th class="py-3.5 px-4 text-right">Details</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-100 text-sm">
          <tr v-for="ord in orders" :key="ord.id" class="hover:bg-gray-50">
            <td class="py-4 px-4 font-extrabold text-black">
              <router-link :to="`/admin/orders/${ord.id}`" class="hover:underline">
                {{ ord.order_number }}
              </router-link>
            </td>
            <td class="py-4 px-4">
              <router-link
                v-if="ord.user"
                :to="`/admin/users/${ord.user.id}`"
                class="font-semibold text-black hover:underline"
              >
                {{ ord.user.full_name }}
              </router-link>
              <p class="text-xs text-gray-500">{{ ord.user?.email }}</p>
            </td>
            <td class="py-4 px-4 text-gray-700">{{ ord.items_count }}</td>
            <td class="py-4 px-4 font-extrabold text-black">
              ${{ Number(ord.total_amount).toFixed(2) }}
            </td>
            <td class="py-4 px-4">
              <StatusBadge :value="ord.status" />
            </td>
            <td class="py-4 px-4">
              <StatusBadge :value="ord.payment_status" />
            </td>
            <td class="py-4 px-4 text-xs text-gray-500">
              {{ formatDateTime(ord.created_at) }}
            </td>
            <td class="py-4 px-4 text-right">
              <router-link
                :to="`/admin/orders/${ord.id}`"
                class="bg-black text-white px-3 py-1.5 text-xs font-bold hover:bg-gray-800"
              >
                Manage
              </router-link>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { adminAPI, extractErrorMessage } from '@/services/api'
import { useToastStore } from '@/stores/toast'
import StatusBadge from '@/components/StatusBadge.vue'

const toastStore = useToastStore()
const orders = ref([])
const loading = ref(true)
const search = ref('')
const statusFilter = ref('')
const paymentFilter = ref('')

function formatDateTime(dateStr) {
  return new Date(dateStr).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

async function loadOrders() {
  loading.value = true
  try {
    const params = { page_size: 50 }
    if (search.value) params.search = search.value
    if (statusFilter.value) params.status = statusFilter.value
    if (paymentFilter.value) params.payment_status = paymentFilter.value
    const resp = await adminAPI.getOrders(params)
    orders.value = resp.data.orders
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'Failed to load orders'))
  } finally {
    loading.value = false
  }
}

onMounted(loadOrders)
</script>
