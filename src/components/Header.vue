<template>
  <header class="bg-white border-b-2 border-black sticky top-0 z-50">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex items-center justify-between h-20">
        <!-- Logo -->
        <router-link to="/" class="flex items-center space-x-2 group">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="h-8 w-8 text-black group-hover:scale-110 transition-transform"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
            />
          </svg>
          <span class="text-xl sm:text-2xl font-extrabold text-black tracking-tight">
            FastAPI Shop
          </span>
        </router-link>

        <!-- Desktop Navigation -->
        <nav class="hidden md:flex items-center space-x-6">
          <router-link
            to="/"
            class="text-gray-700 hover:text-black transition-colors font-medium"
            exact-active-class="text-black font-bold underline underline-offset-4"
          >
            Catalog
          </router-link>

          <template v-if="authStore.isAuthenticated">
            <router-link
              to="/orders"
              class="text-gray-700 hover:text-black transition-colors font-medium"
              active-class="text-black font-bold underline underline-offset-4"
            >
              My Purchases
            </router-link>

            <router-link
              to="/profile"
              class="text-gray-700 hover:text-black transition-colors font-medium"
              active-class="text-black font-bold underline underline-offset-4"
            >
              Profile
            </router-link>

            <router-link
              v-if="authStore.isAdmin"
              to="/admin"
              class="px-3 py-1.5 bg-black text-white text-xs font-bold uppercase tracking-wider hover:bg-gray-800 transition-colors"
            >
              Admin CRM
            </router-link>
          </template>

          <!-- Cart -->
          <router-link
            to="/cart"
            class="relative flex items-center space-x-1.5 text-gray-700 hover:text-black transition-colors font-medium"
            active-class="text-black font-bold"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
            <span>Cart</span>
            <span
              v-if="cartStore.itemsCount > 0"
              class="ml-1 bg-black text-white text-xs font-bold rounded-full h-5 min-w-[20px] px-1 flex items-center justify-center"
            >
              {{ cartStore.itemsCount }}
            </span>
          </router-link>

          <!-- Auth Controls -->
          <div v-if="!authStore.isAuthenticated" class="flex items-center space-x-3 pl-2">
            <router-link
              to="/login"
              class="text-gray-700 hover:text-black font-medium transition-colors"
            >
              Sign In
            </router-link>
            <router-link
              to="/register"
              class="bg-black text-white px-4 py-2 text-sm font-semibold hover:bg-gray-800 transition-colors"
            >
              Sign Up
            </router-link>
          </div>
          <div v-else class="flex items-center space-x-3 pl-2 border-l-2 border-gray-200">
            <span class="text-sm text-gray-600 max-w-[140px] truncate">
              {{ authStore.user?.full_name }}
            </span>
            <button
              type="button"
              class="text-sm text-red-600 hover:text-red-700 font-semibold transition-colors"
              @click="handleLogout"
            >
              Logout
            </button>
          </div>
        </nav>

        <!-- Mobile Cart + Hamburger -->
        <div class="flex items-center gap-4 md:hidden">
          <router-link to="/cart" class="relative text-black p-1">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
            <span
              v-if="cartStore.itemsCount > 0"
              class="absolute -top-1 -right-1 bg-black text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center"
            >
              {{ cartStore.itemsCount }}
            </span>
          </router-link>

          <button
            type="button"
            class="p-2 border-2 border-black text-black"
            aria-label="Toggle Menu"
            @click="mobileOpen = !mobileOpen"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                v-if="!mobileOpen"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M4 6h16M4 12h16M4 18h16"
              />
              <path
                v-else
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      </div>

      <!-- Mobile Menu Drawer -->
      <div v-if="mobileOpen" class="md:hidden border-t-2 border-gray-100 py-4 space-y-3">
        <router-link
          to="/"
          class="block py-2 font-medium text-gray-800 hover:text-black"
          @click="mobileOpen = false"
        >
          Catalog
        </router-link>

        <template v-if="authStore.isAuthenticated">
          <router-link
            to="/orders"
            class="block py-2 font-medium text-gray-800 hover:text-black"
            @click="mobileOpen = false"
          >
            My Purchases
          </router-link>
          <router-link
            to="/profile"
            class="block py-2 font-medium text-gray-800 hover:text-black"
            @click="mobileOpen = false"
          >
            Profile ({{ authStore.user?.full_name }})
          </router-link>
          <router-link
            v-if="authStore.isAdmin"
            to="/admin"
            class="inline-block px-3 py-1.5 bg-black text-white text-xs font-bold uppercase tracking-wider"
            @click="mobileOpen = false"
          >
            Admin CRM
          </router-link>
          <button
            type="button"
            class="block w-full text-left py-2 text-red-600 font-semibold"
            @click="handleLogout"
          >
            Logout
          </button>
        </template>
        <template v-else>
          <router-link
            to="/login"
            class="block py-2 font-medium text-gray-800"
            @click="mobileOpen = false"
          >
            Sign In
          </router-link>
          <router-link
            to="/register"
            class="inline-block bg-black text-white px-4 py-2 text-sm font-semibold"
            @click="mobileOpen = false"
          >
            Sign Up
          </router-link>
        </template>
      </div>
    </div>
  </header>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useCartStore } from '@/stores/cart'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'

defineOptions({
  name: 'AppHeader',
})

const router = useRouter()
const cartStore = useCartStore()
const authStore = useAuthStore()
const toastStore = useToastStore()
const mobileOpen = ref(false)

async function handleLogout() {
  mobileOpen.value = false
  await authStore.logout()
  toastStore.info('You have signed out.')
  router.push('/')
}
</script>
