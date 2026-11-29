<template>
  <div class="min-h-[80vh] bg-white flex items-center justify-center px-4 py-12">
    <div class="w-full max-w-md border-2 border-black bg-white p-8 shadow-sm">
      <div class="mb-8">
        <p class="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1">Welcome back</p>
        <h1 class="text-3xl font-extrabold text-black">Sign In</h1>
      </div>

      <div
        v-if="errorMsg"
        class="mb-6 border-2 border-red-600 bg-red-50 px-4 py-3 text-sm text-red-800 font-medium"
      >
        {{ errorMsg }}
      </div>

      <form class="space-y-5" @submit.prevent="handleSubmit">
        <div>
          <label for="login-email" class="block text-sm font-bold text-black mb-1.5">
            Email Address
          </label>
          <input
            id="login-email"
            v-model.trim="email"
            type="email"
            required
            autocomplete="email"
            placeholder="you@example.com"
            class="w-full border-2 border-gray-200 focus:border-black outline-none px-4 py-3 text-sm"
          />
        </div>

        <div>
          <label for="login-password" class="block text-sm font-bold text-black mb-1.5">
            Password
          </label>
          <input
            id="login-password"
            v-model="password"
            type="password"
            required
            autocomplete="current-password"
            placeholder="••••••••"
            class="w-full border-2 border-gray-200 focus:border-black outline-none px-4 py-3 text-sm"
          />
        </div>

        <button
          type="submit"
          :disabled="authStore.loading"
          class="w-full bg-black text-white py-3.5 px-6 font-bold hover:bg-gray-800 transition-colors disabled:opacity-50"
        >
          {{ authStore.loading ? 'Signing in...' : 'Sign In' }}
        </button>
      </form>

      <p class="mt-6 text-center text-sm text-gray-600">
        Don’t have an account?
        <router-link to="/register" class="font-bold text-black underline hover:text-gray-700">
          Create an account
        </router-link>
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { extractErrorMessage } from '@/services/api'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toastStore = useToastStore()

const email = ref('')
const password = ref('')
const errorMsg = ref('')

async function handleSubmit() {
  errorMsg.value = ''
  try {
    const user = await authStore.login(email.value, password.value)
    toastStore.success(`Welcome back, ${user.full_name}!`)
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : null
    if (redirect && redirect.startsWith('/')) {
      router.push(redirect)
    } else if (user.role === 'ADMIN') {
      router.push('/admin')
    } else {
      router.push('/')
    }
  } catch (err) {
    errorMsg.value = extractErrorMessage(err, 'Invalid email or password')
  }
}
</script>
