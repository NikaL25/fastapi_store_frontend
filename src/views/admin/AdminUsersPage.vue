<template>
  <div class="space-y-6">
    <!-- Filters -->
    <div class="bg-white border-2 border-gray-200 p-5 flex flex-col md:flex-row gap-4 md:items-center justify-between">
      <div class="flex flex-col sm:flex-row gap-3 flex-grow">
        <input
          v-model.trim="search"
          type="search"
          placeholder="Search by name or email..."
          class="border-2 border-gray-200 focus:border-black outline-none px-4 py-2 text-sm w-full sm:w-72"
          @keyup.enter="loadUsers"
        />
        <select
          v-model="roleFilter"
          class="border-2 border-gray-200 focus:border-black outline-none px-4 py-2 text-sm bg-white"
          @change="loadUsers"
        >
          <option value="">All Roles</option>
          <option value="USER">Customers (USER)</option>
          <option value="ADMIN">Administrator (ADMIN)</option>
        </select>
        <label class="inline-flex items-center gap-2 text-sm text-gray-700 font-medium">
          <input v-model="includeDeleted" type="checkbox" class="accent-black" @change="loadUsers" />
          Include deactivated
        </label>
      </div>

      <button
        type="button"
        class="bg-black text-white px-5 py-2 text-sm font-bold hover:bg-gray-800"
        @click="loadUsers"
      >
        Search
      </button>
    </div>

    <!-- Users Table -->
    <div class="bg-white border-2 border-gray-200 overflow-x-auto">
      <div v-if="loading" class="p-12 text-center text-gray-500">Loading users...</div>
      <div v-else-if="users.length === 0" class="p-12 text-center text-gray-500">
        No users matched your criteria.
      </div>
      <table v-else class="w-full text-left border-collapse">
        <thead>
          <tr class="border-b-2 border-gray-200 bg-gray-50 text-xs font-extrabold uppercase tracking-wider text-gray-600">
            <th class="py-3.5 px-4">User</th>
            <th class="py-3.5 px-4">Role</th>
            <th class="py-3.5 px-4">Registered</th>
            <th class="py-3.5 px-4">Orders / Items</th>
            <th class="py-3.5 px-4">Total Orders</th>
            <th class="py-3.5 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-100 text-sm">
          <tr v-for="u in users" :key="u.id" class="hover:bg-gray-50">
            <td class="py-4 px-4">
              <router-link :to="`/admin/users/${u.id}`" class="font-bold text-black hover:underline">
                {{ u.full_name }}
              </router-link>
              <p class="text-xs text-gray-500">{{ u.email }}</p>
            </td>
            <td class="py-4 px-4 space-x-1">
              <StatusBadge :value="u.role" />
              <StatusBadge v-if="u.is_deleted" value="DELETED" label="Deactivated" />
            </td>
            <td class="py-4 px-4 text-gray-600">{{ formatDate(u.created_at) }}</td>
            <td class="py-4 px-4 font-semibold text-black">
              {{ u.orders_count }} / {{ u.total_items_ordered }} items
            </td>
            <td class="py-4 px-4 font-bold text-black">
              ${{ Number(u.total_spent).toFixed(2) }}
            </td>
            <td class="py-4 px-4 text-right space-x-3">
              <router-link
                :to="`/admin/users/${u.id}`"
                class="text-xs font-bold text-black underline"
              >
                Inspect
              </router-link>
              <button
                v-if="u.role !== 'ADMIN' && !u.is_deleted"
                type="button"
                class="text-xs font-bold text-red-600 hover:underline"
                @click="targetUser = u"
              >
                Delete
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <ConfirmModal
      :open="Boolean(targetUser)"
      title="Deactivate User Account"
      :message="`Deactivate '${targetUser?.email}'? Their active sessions will be revoked immediately while preserving historical orders.`"
      confirm-text="Deactivate User"
      danger
      :loading="deleting"
      @cancel="targetUser = null"
      @confirm="confirmDeleteUser"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { adminAPI, extractErrorMessage } from '@/services/api'
import { useToastStore } from '@/stores/toast'
import StatusBadge from '@/components/StatusBadge.vue'
import ConfirmModal from '@/components/ConfirmModal.vue'

const toastStore = useToastStore()
const users = ref([])
const loading = ref(true)
const search = ref('')
const roleFilter = ref('')
const includeDeleted = ref(false)
const targetUser = ref(null)
const deleting = ref(false)

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

async function loadUsers() {
  loading.value = true
  try {
    const params = { include_deleted: includeDeleted.value, page_size: 50 }
    if (search.value) params.search = search.value
    if (roleFilter.value) params.role = roleFilter.value
    const resp = await adminAPI.getUsers(params)
    users.value = resp.data.users
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'Failed to load users'))
  } finally {
    loading.value = false
  }
}

async function confirmDeleteUser() {
  if (!targetUser.value) return
  deleting.value = true
  try {
    await adminAPI.deleteUser(targetUser.value.id)
    toastStore.info('User deactivated. Order history preserved.')
    targetUser.value = null
    await loadUsers()
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'Could not delete user'))
  } finally {
    deleting.value = false
  }
}

onMounted(loadUsers)
</script>
