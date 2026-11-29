<template>
  <div class="min-h-[80vh] bg-white flex items-center justify-center px-4 py-12">
    <div class="w-full max-w-md border-2 border-black bg-white p-8 shadow-sm">
      <div class="mb-8">
        <p class="text-xs font-bold uppercase tracking-widest text-gray-500 mb-1">New Customer</p>
        <h1 class="text-3xl font-extrabold text-black">Create Account</h1>
      </div>

      <div
        v-if="errorMsg"
        class="mb-6 border-2 border-red-600 bg-red-50 px-4 py-3 text-sm text-red-800 font-medium"
      >
        {{ errorMsg }}
      </div>

      <form class="space-y-5" @submit.prevent="handleSubmit">
        <div>
          <label for="reg-name" class="block text-sm font-bold text-black mb-1.5">Full Name</label>
          <input
            id="reg-name"
            v-model.trim="fullName"
            type="text"
            required
            minlength="2"
            maxlength="150"
            placeholder="Jane Doe"
            class="w-full border-2 border-gray-200 focus:border-black outline-none px-4 py-3 text-sm"
          />
        </div>

        <div>
          <label for="reg-email" class="block text-sm font-bold text-black mb-1.5">
            Email Address
          </label>
          <input
            id="reg-email"
            v-model.trim="email"
            type="email"
            required
            autocomplete="email"
            placeholder="jane@example.com"
            class="w-full border-2 border-gray-200 focus:border-black outline-none px-4 py-3 text-sm"
          />
        </div>

        <div>
          <label for="reg-password" class="block text-sm font-bold text-black mb-1.5">
            Password
          </label>
          <input
            id="reg-password"
            v-model="password"
            type="password"
            required
            minlength="8"
            autocomplete="new-password"
            placeholder="Min. 8 chars, upper, lower & digit"
            class="w-full border-2 border-gray-200 focus:border-black outline-none px-4 py-3 text-sm"
          />
          <ul class="mt-2 text-xs space-y-1 text-gray-500">
            <li :class="password.length >= 8 ? 'text-green-700 font-medium' : ''">
              • At least 8 characters
            </li>
            <li :class="/[A-Z]/.test(password) && /[a-z]/.test(password) ? 'text-green-700 font-medium' : ''">
              • Uppercase and lowercase letters
            </li>
            <li :class="/\d/.test(password) ? 'text-green-700 font-medium' : ''">
              • At least one number
            </li>
          </ul>
        </div>

        <div>
          <label for="reg-confirm" class="block text-sm font-bold text-black mb-1.5">
            Confirm Password
          </label>
          <input
            id="reg-confirm"
            v-model="confirmPassword"
            type="password"
            required
            autocomplete="new-password"
            placeholder="Repeat password"
            class="w-full border-2 border-gray-200 focus:border-black outline-none px-4 py-3 text-sm"
          />
        </div>

        <button
          type="submit"
          :disabled="authStore.loading"
          class="w-full bg-black text-white py-3.5 px-6 font-bold hover:bg-gray-800 transition-colors disabled:opacity-50"
        >
          {{ authStore.loading ? 'Creating account...' : 'Create Account' }}
        </button>
      </form>

      <p class="mt-6 text-center text-sm text-gray-600">
        Already have an account?
        <router-link to="/login" class="font-bold text-black underline hover:text-gray-700">
          Sign in
        </router-link>
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { extractErrorMessage } from '@/services/api'

const router = useRouter()
const authStore = useAuthStore()
const toastStore = useToastStore()

const fullName = ref('')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const errorMsg = ref('')

async function handleSubmit() {
  errorMsg.value = ''
  if (password.value !== confirmPassword.value) {
    errorMsg.value = 'Passwords do not match.'
    return
  }

  try {
    await authStore.register({
      full_name: fullName.value,
      email: email.value,
      password: password.value,
    })
    toastStore.success('Account created successfully!')
    router.push('/profile')
  } catch (err) {
    errorMsg.value = extractErrorMessage(err, 'Registration failed')
  }
}
</script>
