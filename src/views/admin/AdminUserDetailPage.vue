<template>
  <div class="space-y-8">
    <router-link
      to="/admin/users"
      class="inline-flex items-center text-sm font-bold text-gray-700 hover:text-black"
    >
      ← Back to Users
    </router-link>

    <div v-if="loading" class="h-64 bg-white border-2 border-gray-200 animate-pulse" />

    <template v-else-if="detail">
      <!-- Customer Profile Card -->
      <div class="bg-white border-2 border-black p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div class="flex items-center gap-2 mb-2">
            <StatusBadge :value="detail.role" />
            <StatusBadge v-if="detail.is_deleted" value="DELETED" label="Deactivated" />
            <StatusBadge v-else value="ACTIVE" label="Active" />
          </div>
          <h2 class="text-2xl sm:text-3xl font-extrabold text-black">{{ detail.full_name }}</h2>
          <p class="text-gray-600 text-sm">{{ detail.email }}</p>
          <p class="text-xs text-gray-400 mt-1">
            Registered on {{ formatDateTime(detail.created_at) }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-6">
          <div>
            <p class="text-xs font-bold uppercase text-gray-500">Orders</p>
            <p class="text-2xl font-extrabold text-black">{{ detail.orders_count }}</p>
          </div>
          <div>
            <p class="text-xs font-bold uppercase text-gray-500">Items Ordered</p>
            <p class="text-2xl font-extrabold text-black">{{ detail.total_items_ordered }}</p>
          </div>
          <div>
            <p class="text-xs font-bold uppercase text-gray-500">Total Value</p>
            <p class="text-2xl font-extrabold text-black">
              ${{ Number(detail.total_orders_amount).toFixed(2) }}
            </p>
            <p class="text-xs text-green-700 font-semibold">
              Paid: ${{ Number(detail.paid_spent_amount).toFixed(2) }}
            </p>
          </div>

          <button
            v-if="detail.role !== 'ADMIN' && !detail.is_deleted"
            type="button"
            class="border-2 border-red-600 text-red-600 hover:bg-red-600 hover:text-white px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors"
            @click="showDeleteModal = true"
          >
            Deactivate User
          </button>
        </div>
      </div>

      <!-- Ordered Products Breakdown -->
      <div class="bg-white border-2 border-gray-200">
        <div class="px-6 py-4 border-b-2 border-gray-100">
          <h3 class="text-lg font-extrabold text-black">Products Ordered by Customer</h3>
        </div>
        <div
          v-if="detail.ordered_products.length === 0"
          class="p-8 text-center text-sm text-gray-500"
        >
          This user has not ordered any products yet.
        </div>
        <div v-else class="divide-y divide-gray-100">
          <div
            v-for="(prod, idx) in detail.ordered_products"
            :key="idx"
            class="px-6 py-4 flex items-center justify-between gap-4"
          >
            <div>
              <p class="font-bold text-black text-sm">{{ prod.product_name }}</p>
              <p class="text-xs text-gray-500">Total quantity ordered: {{ prod.total_quantity }}</p>
            </div>
            <p class="font-extrabold text-black text-sm">
              ${{ Number(prod.total_subtotal).toFixed(2) }}
            </p>
          </div>
        </div>
      </div>

      <!-- Customer Order History -->
      <div class="bg-white border-2 border-gray-200">
        <div class="px-6 py-4 border-b-2 border-gray-100">
          <h3 class="text-lg font-extrabold text-black">Order History ({{ detail.orders.length }})</h3>
        </div>
        <div v-if="detail.orders.length === 0" class="p-8 text-center text-sm text-gray-500">
          No orders recorded.
        </div>
        <div v-else class="divide-y divide-gray-100">
          <div
            v-for="ord in detail.orders"
            :key="ord.id"
            class="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div>
              <router-link
                :to="`/admin/orders/${ord.id}`"
                class="font-bold text-black hover:underline"
              >
                {{ ord.order_number }}
              </router-link>
              <p class="text-xs text-gray-500">
                {{ formatDateTime(ord.created_at) }} · {{ ord.items_count }} items
              </p>
            </div>
            <div class="flex items-center gap-3">
              <StatusBadge :value="ord.status" />
              <StatusBadge :value="ord.payment_status" />
              <span class="font-extrabold text-black">
                ${{ Number(ord.total_amount).toFixed(2) }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </template>

    <ConfirmModal
      :open="showDeleteModal"
      title="Deactivate User Account"
      :message="`Deactivate '${detail?.email}'? Purchase records will remain intact.`"
      confirm-text="Deactivate"
      danger
      :loading="deleting"
      @cancel="showDeleteModal = false"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { adminAPI, extractErrorMessage } from '@/services/api'
import { useToastStore } from '@/stores/toast'
import StatusBadge from '@/components/StatusBadge.vue'
import ConfirmModal from '@/components/ConfirmModal.vue'

const route = useRoute()
const toastStore = useToastStore()
const detail = ref(null)
const loading = ref(true)
const showDeleteModal = ref(false)
const deleting = ref(false)

function formatDateTime(dateStr) {
  return new Date(dateStr).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

async function loadUserDetail() {
  loading.value = true
  try {
    const resp = await adminAPI.getUserDetail(Number(route.params.id))
    detail.value = resp.data
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'User not found'))
  } finally {
    loading.value = false
  }
}

async function confirmDelete() {
  deleting.value = true
  try {
    await adminAPI.deleteUser(detail.value.id)
    showDeleteModal.value = false
    toastStore.info('User deactivated.')
    await loadUserDetail()
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'Could not deactivate user'))
  } finally {
    deleting.value = false
  }
}

onMounted(loadUserDetail)
</script>
