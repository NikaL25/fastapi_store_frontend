<template>
  <div class="space-y-8">
    <!-- Loading Skeleton -->
    <div v-if="loading" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
      <div v-for="n in 8" :key="n" class="h-28 bg-white border-2 border-gray-200" />
    </div>

    <template v-else-if="stats">
      <!-- KPI Grid -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white border-2 border-gray-200 p-5">
          <p class="text-xs font-bold uppercase tracking-wider text-gray-500">Total Users</p>
          <p class="text-3xl font-extrabold text-black mt-2">{{ stats.total_users }}</p>
        </div>

        <div class="bg-white border-2 border-gray-200 p-5">
          <p class="text-xs font-bold uppercase tracking-wider text-gray-500">Products / Categories</p>
          <p class="text-3xl font-extrabold text-black mt-2">
            {{ stats.total_products }}
            <span class="text-base font-semibold text-gray-400">/ {{ stats.total_categories }}</span>
          </p>
        </div>

        <div class="bg-white border-2 border-gray-200 p-5">
          <p class="text-xs font-bold uppercase tracking-wider text-gray-500">Total Orders</p>
          <p class="text-3xl font-extrabold text-black mt-2">{{ stats.total_orders }}</p>
        </div>

        <div class="bg-white border-2 border-black p-5">
          <p class="text-xs font-bold uppercase tracking-wider text-gray-500">Total Orders Value</p>
          <p class="text-3xl font-extrabold text-black mt-2">
            ${{ Number(stats.total_orders_amount).toFixed(2) }}
          </p>
          <p class="text-xs text-green-700 font-semibold mt-1">
            Paid via PayPal: ${{ Number(stats.paid_revenue_amount).toFixed(2) }}
          </p>
        </div>

        <div class="bg-white border-2 border-gray-200 p-5">
          <p class="text-xs font-bold uppercase tracking-wider text-amber-700">New Orders (Pending)</p>
          <p class="text-2xl font-extrabold text-black mt-2">{{ stats.new_orders_count }}</p>
        </div>

        <div class="bg-white border-2 border-gray-200 p-5">
          <p class="text-xs font-bold uppercase tracking-wider text-blue-700">Processing</p>
          <p class="text-2xl font-extrabold text-black mt-2">{{ stats.processing_orders_count }}</p>
        </div>

        <div class="bg-white border-2 border-gray-200 p-5">
          <p class="text-xs font-bold uppercase tracking-wider text-green-700">Completed Orders</p>
          <p class="text-2xl font-extrabold text-black mt-2">{{ stats.completed_orders_count }}</p>
        </div>

        <div class="bg-white border-2 border-gray-200 p-5">
          <p class="text-xs font-bold uppercase tracking-wider text-gray-500">Paid Orders</p>
          <p class="text-2xl font-extrabold text-black mt-2">{{ stats.paid_orders_count }}</p>
        </div>
      </div>

      <!-- Recent Orders & Recent Users -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <!-- Recent Orders -->
        <div class="bg-white border-2 border-gray-200">
          <div class="px-6 py-4 border-b-2 border-gray-100 flex items-center justify-between">
            <h2 class="text-lg font-extrabold text-black">Latest Orders</h2>
            <router-link to="/admin/orders" class="text-xs font-bold text-black underline">
              View All →
            </router-link>
          </div>
          <div v-if="stats.recent_orders.length === 0" class="p-8 text-center text-sm text-gray-500">
            No orders have been placed yet.
          </div>
          <div v-else class="divide-y-2 divide-gray-100">
            <div
              v-for="ord in stats.recent_orders"
              :key="ord.id"
              class="px-6 py-4 flex items-center justify-between gap-3"
            >
              <div>
                <router-link
                  :to="`/admin/orders/${ord.id}`"
                  class="font-bold text-sm text-black hover:underline"
                >
                  {{ ord.order_number }}
                </router-link>
                <p class="text-xs text-gray-500">
                  {{ ord.user?.email || `User #${ord.user_id}` }} · {{ formatDate(ord.created_at) }}
                </p>
              </div>
              <div class="flex items-center gap-2">
                <StatusBadge :value="ord.status" />
                <span class="font-extrabold text-sm text-black">
                  ${{ Number(ord.total_amount).toFixed(2) }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Recent Users -->
        <div class="bg-white border-2 border-gray-200">
          <div class="px-6 py-4 border-b-2 border-gray-100 flex items-center justify-between">
            <h2 class="text-lg font-extrabold text-black">Recently Registered Users</h2>
            <router-link to="/admin/users" class="text-xs font-bold text-black underline">
              View All →
            </router-link>
          </div>
          <div v-if="stats.recent_users.length === 0" class="p-8 text-center text-sm text-gray-500">
            No users registered yet.
          </div>
          <div v-else class="divide-y-2 divide-gray-100">
            <div
              v-for="u in stats.recent_users"
              :key="u.id"
              class="px-6 py-4 flex items-center justify-between gap-3"
            >
              <div class="min-w-0">
                <router-link
                  :to="`/admin/users/${u.id}`"
                  class="font-bold text-sm text-black hover:underline block truncate"
                >
                  {{ u.full_name }}
                </router-link>
                <p class="text-xs text-gray-500 truncate">{{ u.email }}</p>
              </div>
              <div class="flex items-center gap-2 flex-shrink-0">
                <StatusBadge :value="u.role" />
                <span class="text-xs text-gray-400">{{ formatDate(u.created_at) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { adminAPI, extractErrorMessage } from '@/services/api'
import { useToastStore } from '@/stores/toast'
import StatusBadge from '@/components/StatusBadge.vue'

const toastStore = useToastStore()
const stats = ref(null)
const loading = ref(true)

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

onMounted(async () => {
  try {
    const resp = await adminAPI.getDashboard()
    stats.value = resp.data
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'Failed to load dashboard statistics'))
  } finally {
    loading.value = false
  }
})
</script>
