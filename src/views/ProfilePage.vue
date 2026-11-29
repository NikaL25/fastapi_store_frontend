<template>
  <div class="min-h-screen bg-white">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10">
        <div>
          <p class="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1">
            Personal Account
          </p>
          <h1 class="text-3xl sm:text-4xl font-extrabold text-black">My Profile</h1>
        </div>
        <router-link
          to="/orders"
          class="inline-flex items-center justify-center bg-black text-white px-6 py-3 font-semibold hover:bg-gray-800 transition-colors"
        >
          View My Purchases →
        </router-link>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-pulse">
        <div class="h-64 bg-gray-100 border-2 border-gray-200" />
        <div class="lg:col-span-2 h-96 bg-gray-100 border-2 border-gray-200" />
      </div>

      <div v-else-if="profile" class="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <!-- Left Overview Card -->
        <div class="space-y-6">
          <div class="border-2 border-black p-6 bg-white">
            <div class="flex items-center justify-between mb-4">
              <StatusBadge :value="profile.role" />
              <span class="text-xs text-gray-500">
                Joined {{ formatDate(profile.created_at) }}
              </span>
            </div>
            <h2 class="text-2xl font-extrabold text-black mb-1">{{ profile.full_name }}</h2>
            <p class="text-gray-600 text-sm mb-4 break-all">{{ profile.email }}</p>

            <div
              v-if="profile.pending_email"
              class="mb-4 p-3 bg-amber-50 border border-amber-300 text-xs text-amber-900"
            >
              Pending confirmation for: <strong>{{ profile.pending_email }}</strong>
            </div>

            <div class="border-t-2 border-gray-100 pt-4 grid grid-cols-2 gap-4">
              <div>
                <p class="text-xs uppercase text-gray-500 font-semibold">Orders</p>
                <p class="text-2xl font-extrabold text-black">{{ profile.orders_count }}</p>
              </div>
              <div>
                <p class="text-xs uppercase text-gray-500 font-semibold">Paid Total</p>
                <p class="text-2xl font-extrabold text-black">
                  ${{ Number(profile.total_spent).toFixed(2) }}
                </p>
              </div>
            </div>
          </div>

          <!-- Navigation Tabs -->
          <div class="border-2 border-gray-200 bg-white divide-y-2 divide-gray-100">
            <button
              v-for="tab in tabs"
              :key="tab.id"
              type="button"
              :class="[
                'w-full text-left px-5 py-3.5 font-semibold text-sm transition-colors',
                activeTab === tab.id ? 'bg-black text-white' : 'text-gray-700 hover:bg-gray-50',
              ]"
              @click="activeTab = tab.id"
            >
              {{ tab.label }}
            </button>
          </div>
        </div>

        <!-- Right Settings Panel -->
        <div class="lg:col-span-2 space-y-8">
          <!-- Tab 1: Edit Name & Email -->
          <div v-if="activeTab === 'details'" class="space-y-8">
            <section class="border-2 border-gray-200 p-6 sm:p-8 bg-white">
              <h3 class="text-xl font-extrabold text-black mb-6">Edit Personal Details</h3>
              <form class="space-y-5" @submit.prevent="handleUpdateName">
                <div>
                  <label class="block text-sm font-bold text-black mb-1.5">Full Name</label>
                  <input
                    v-model.trim="editFullName"
                    type="text"
                    required
                    minlength="2"
                    maxlength="150"
                    class="w-full border-2 border-gray-200 focus:border-black outline-none px-4 py-3 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  :disabled="savingName"
                  class="bg-black text-white px-6 py-3 font-semibold hover:bg-gray-800 disabled:opacity-50"
                >
                  {{ savingName ? 'Saving...' : 'Save Changes' }}
                </button>
              </form>
            </section>

            <section class="border-2 border-gray-200 p-6 sm:p-8 bg-white">
              <h3 class="text-xl font-extrabold text-black mb-2">Change Email Address</h3>
              <p class="text-sm text-gray-500 mb-6">
                A confirmation link will be sent to your new email address before changing.
              </p>

              <form class="space-y-4" @submit.prevent="handleRequestEmailChange">
                <div>
                  <label class="block text-sm font-bold text-black mb-1.5">New Email</label>
                  <input
                    v-model.trim="newEmail"
                    type="email"
                    required
                    placeholder="new-email@example.com"
                    class="w-full border-2 border-gray-200 focus:border-black outline-none px-4 py-3 text-sm"
                  />
                </div>
                <div>
                  <label class="block text-sm font-bold text-black mb-1.5">
                    Current Password (for verification)
                  </label>
                  <input
                    v-model="emailCurrentPassword"
                    type="password"
                    required
                    class="w-full border-2 border-gray-200 focus:border-black outline-none px-4 py-3 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  :disabled="savingEmail"
                  class="bg-black text-white px-6 py-3 font-semibold hover:bg-gray-800 disabled:opacity-50"
                >
                  {{ savingEmail ? 'Sending confirmation...' : 'Request Email Update' }}
                </button>
              </form>

              <div
                v-if="devConfirmUrl"
                class="mt-4 p-4 border-2 border-black bg-gray-50 text-xs break-all"
              >
                <p class="font-bold text-black mb-1">
                  Development Mode Confirmation Link (no SMTP configured):
                </p>
                <router-link :to="devConfirmRelativePath" class="underline font-semibold text-black">
                  Click here to confirm new email immediately
                </router-link>
              </div>
            </section>
          </div>

          <!-- Tab 2: Change Password -->
          <section
            v-else-if="activeTab === 'password'"
            class="border-2 border-gray-200 p-6 sm:p-8 bg-white"
          >
            <h3 class="text-xl font-extrabold text-black mb-2">Change Password</h3>
            <p class="text-sm text-gray-500 mb-6">
              Updating your password automatically signs out all other active devices.
            </p>

            <form class="space-y-4" @submit.prevent="handleChangePassword">
              <div>
                <label class="block text-sm font-bold text-black mb-1.5">Current Password</label>
                <input
                  v-model="currentPassword"
                  type="password"
                  required
                  class="w-full border-2 border-gray-200 focus:border-black outline-none px-4 py-3 text-sm"
                />
              </div>
              <div>
                <label class="block text-sm font-bold text-black mb-1.5">New Password</label>
                <input
                  v-model="newPassword"
                  type="password"
                  required
                  minlength="8"
                  placeholder="Min. 8 chars, upper, lower & digit"
                  class="w-full border-2 border-gray-200 focus:border-black outline-none px-4 py-3 text-sm"
                />
              </div>
              <div>
                <label class="block text-sm font-bold text-black mb-1.5">
                  Confirm New Password
                </label>
                <input
                  v-model="confirmNewPassword"
                  type="password"
                  required
                  class="w-full border-2 border-gray-200 focus:border-black outline-none px-4 py-3 text-sm"
                />
              </div>
              <button
                type="submit"
                :disabled="savingPassword"
                class="bg-black text-white px-6 py-3 font-semibold hover:bg-gray-800 disabled:opacity-50"
              >
                {{ savingPassword ? 'Updating password...' : 'Update Password' }}
              </button>
            </form>
          </section>

          <!-- Tab 3: Active Sessions -->
          <section
            v-else-if="activeTab === 'sessions'"
            class="border-2 border-gray-200 p-6 sm:p-8 bg-white"
          >
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h3 class="text-xl font-extrabold text-black">Active Sessions</h3>
                <p class="text-sm text-gray-500">Manage devices currently signed into your account.</p>
              </div>
              <button
                type="button"
                class="border-2 border-red-600 text-red-600 hover:bg-red-600 hover:text-white px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors"
                @click="showLogoutAllModal = true"
              >
                Sign Out Everywhere
              </button>
            </div>

            <div v-if="sessions.length === 0" class="text-sm text-gray-500 py-6 text-center">
              No active refresh sessions recorded.
            </div>
            <div v-else class="divide-y-2 divide-gray-100">
              <div
                v-for="session in sessions"
                :key="session.id"
                class="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div class="flex items-center gap-2">
                    <span class="font-bold text-sm text-black">
                      {{ session.user_agent || 'Browser / API Session' }}
                    </span>
                    <span
                      v-if="session.is_current"
                      class="bg-black text-white text-[10px] font-bold uppercase px-2 py-0.5"
                    >
                      Current
                    </span>
                  </div>
                  <p class="text-xs text-gray-500 mt-1">
                    IP: {{ session.ip_address || 'Unknown' }} · Signed in
                    {{ formatDate(session.created_at) }}
                  </p>
                </div>

                <button
                  v-if="!session.is_current"
                  type="button"
                  class="text-xs font-bold text-red-600 hover:underline self-start sm:self-center"
                  @click="handleRevokeSession(session.id)"
                >
                  Revoke
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>

    <ConfirmModal
      :open="showLogoutAllModal"
      title="Terminate All Active Sessions"
      message="This will immediately sign out your account on all browsers and devices, including this one."
      confirm-text="Sign Out All"
      danger
      @cancel="showLogoutAllModal = false"
      @confirm="confirmLogoutAll"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  authAPI,
  profileAPI,
  extractErrorMessage,
  setApiTokens,
} from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import StatusBadge from '@/components/StatusBadge.vue'
import ConfirmModal from '@/components/ConfirmModal.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toastStore = useToastStore()

const tabs = [
  { id: 'details', label: 'Personal Info & Email' },
  { id: 'password', label: 'Change Password' },
  { id: 'sessions', label: 'Active Sessions' },
]

const activeTab = ref(route.query.tab === 'password' ? 'password' : 'details')
const loading = ref(true)
const profile = ref(null)
const sessions = ref([])

const editFullName = ref('')
const savingName = ref(false)

const newEmail = ref('')
const emailCurrentPassword = ref('')
const savingEmail = ref(false)
const devConfirmUrl = ref('')

const currentPassword = ref('')
const newPassword = ref('')
const confirmNewPassword = ref('')
const savingPassword = ref(false)

const showLogoutAllModal = ref(false)

const devConfirmRelativePath = computed(() => {
  if (!devConfirmUrl.value) return '/profile'
  try {
    const u = new URL(devConfirmUrl.value)
    return `${u.pathname}${u.search}`
  } catch {
    return '/profile'
  }
})

async function loadProfile() {
  loading.value = true
  try {
    const resp = await profileAPI.getSummary()
    profile.value = resp.data
    editFullName.value = resp.data.full_name
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'Failed to load profile'))
  } finally {
    loading.value = false
  }
}

async function loadSessions() {
  try {
    const resp = await authAPI.listSessions()
    sessions.value = resp.data
  } catch {
    sessions.value = []
  }
}

watch(activeTab, (tab) => {
  if (tab === 'sessions') loadSessions()
})

async function handleUpdateName() {
  savingName.value = true
  try {
    const resp = await profileAPI.updateProfile({ full_name: editFullName.value })
    profile.value = resp.data
    await authStore.refreshUser()
    toastStore.success('Profile updated!')
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'Could not update profile'))
  } finally {
    savingName.value = false
  }
}

async function handleRequestEmailChange() {
  savingEmail.value = true
  devConfirmUrl.value = ''
  try {
    const resp = await profileAPI.requestEmailChange({
      new_email: newEmail.value,
      current_password: emailCurrentPassword.value,
    })
    toastStore.success(resp.data.message)
    if (resp.data.dev_confirm_url) {
      devConfirmUrl.value = resp.data.dev_confirm_url
    }
    emailCurrentPassword.value = ''
    await loadProfile()
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'Could not request email update'))
  } finally {
    savingEmail.value = false
  }
}

async function handleChangePassword() {
  if (newPassword.value !== confirmNewPassword.value) {
    toastStore.error('New passwords do not match.')
    return
  }
  savingPassword.value = true
  try {
    const resp = await profileAPI.changePassword({
      current_password: currentPassword.value,
      new_password: newPassword.value,
    })
    setApiTokens({
      accessToken: resp.data.access_token,
      csrfToken: resp.data.csrf_token,
    })
    currentPassword.value = ''
    newPassword.value = ''
    confirmNewPassword.value = ''
    toastStore.success(resp.data.message)
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'Could not change password'))
  } finally {
    savingPassword.value = false
  }
}

async function handleRevokeSession(sessionId) {
  try {
    await authAPI.revokeSession(sessionId)
    toastStore.info('Session terminated.')
    await loadSessions()
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'Failed to revoke session'))
  }
}

async function confirmLogoutAll() {
  showLogoutAllModal.value = false
  await authStore.logoutAllSessions()
  toastStore.info('Signed out from all devices.')
  router.push('/login')
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

onMounted(async () => {
  await loadProfile()
  if (activeTab.value === 'sessions') {
    await loadSessions()
  }
})
</script>
