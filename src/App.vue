<template>
  <div id="app" class="min-h-screen flex flex-col bg-gray-50">
    <Header />

    <div class="flex-grow">
      <RouterView />
    </div>

    <footer class="bg-white border-t-2 border-black mt-16">
      <div class="max-w-7xl mx-auto px-4 py-8">
        <div class="text-center text-gray-600">
          <p class="mb-1 font-medium text-black">© 2026 FastAPI Shop. All rights reserved.</p>
          <p class="text-sm">Built with FastAPI, Neon PostgreSQL &amp; Vue 3</p>
        </div>
      </div>
    </footer>

    <ToastContainer />
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { RouterView } from 'vue-router'
import Header from '@/components/Header.vue'
import ToastContainer from '@/components/ToastContainer.vue'
import { useCartStore } from '@/stores/cart'
import { useAuthStore } from '@/stores/auth'

const cartStore = useCartStore()
const authStore = useAuthStore()

onMounted(async () => {
  cartStore.initCart()
  await authStore.initAuth()
})
</script>
