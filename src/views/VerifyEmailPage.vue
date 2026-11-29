<template>
  <div class="min-h-[70vh] bg-white flex items-center justify-center px-4 py-12">
    <div class="max-w-md w-full border-2 border-black p-8 text-center">
      <div v-if="loading" class="py-8">
        <div class="inline-block animate-spin rounded-full h-10 w-10 border-b-2 border-black mb-4" />
        <p class="text-gray-600 font-medium">Confirming your email address...</p>
      </div>

      <div v-else-if="verifiedUser">
        <div class="w-12 h-12 bg-black text-white flex items-center justify-center mx-auto mb-4 text-xl font-bold">
          ✓
        </div>
        <h1 class="text-2xl font-extrabold text-black mb-2">Email Verified</h1>
        <p class="text-gray-600 text-sm mb-6">
          Your email <span class="font-bold text-black">{{ verifiedUser.email }}</span> has been confirmed.
        </p>
        <router-link
          to="/profile"
          class="inline-block bg-black text-white px-6 py-3 font-semibold hover:bg-gray-800"
        >
          Go to My Profile
        </router-link>
      </div>

      <div v-else>
        <h1 class="text-2xl font-extrabold text-red-600 mb-2">Verification Failed</h1>
        <p class="text-gray-600 text-sm mb-6">{{ errorMsg }}</p>
        <router-link
          to="/"
          class="inline-block bg-black text-white px-6 py-3 font-semibold hover:bg-gray-800"
        >
          Return Home
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { authAPI, extractErrorMessage } from '@/services/api'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const authStore = useAuthStore()

const loading = ref(true)
const verifiedUser = ref(null)
const errorMsg = ref('')

onMounted(async () => {
  const token = typeof route.query.token === 'string' ? route.query.token : ''
  if (!token) {
    errorMsg.value = 'Missing email confirmation token.'
    loading.value = false
    return
  }

  try {
    const resp = await authAPI.verifyEmail(token)
    verifiedUser.value = resp.data
    await authStore.refreshUser()
  } catch (err) {
    errorMsg.value = extractErrorMessage(err, 'Invalid or expired confirmation link.')
  } finally {
    loading.value = false
  }
})
</script>
