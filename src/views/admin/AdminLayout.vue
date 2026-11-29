<template>
  <div class="min-h-screen bg-gray-50">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- CRM Top Bar -->
      <div class="bg-white border-2 border-black p-5 sm:p-6 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p class="text-xs font-bold uppercase tracking-widest text-gray-500">
            Administration Console
          </p>
          <h1 class="text-2xl sm:text-3xl font-extrabold text-black">FastAPI Shop CRM</h1>
        </div>

        <nav class="flex flex-wrap gap-2">
          <router-link
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            :class="[
              'px-4 py-2 text-sm font-bold border-2 transition-colors',
              isActive(item)
                ? 'bg-black text-white border-black'
                : 'bg-white text-gray-800 border-gray-200 hover:border-black',
            ]"
          >
            {{ item.label }}
          </router-link>
        </nav>
      </div>

      <!-- CRM Sub-page -->
      <RouterView />
    </div>
  </div>
</template>

<script setup>
import { useRoute, RouterView } from 'vue-router'

const route = useRoute()

const navItems = [
  { to: '/admin', label: 'Dashboard', exact: true },
  { to: '/admin/orders', label: 'Orders', exact: false },
  { to: '/admin/products', label: 'Products', exact: false },
  { to: '/admin/users', label: 'Users', exact: false },
]

function isActive(item) {
  if (item.exact) {
    return route.path === item.to
  }
  return route.path.startsWith(item.to)
}
</script>
