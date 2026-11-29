<template>
  <div class="min-h-[75vh] bg-white flex items-center justify-center px-4 py-12">
    <div class="max-w-lg w-full border-2 border-black p-8 text-center bg-white">
      <div class="w-14 h-14 bg-gray-100 border-2 border-black text-black flex items-center justify-center mx-auto mb-5 text-xl font-bold">
        ×
      </div>
      <h1 class="text-3xl font-extrabold text-black mb-2">Payment Cancelled</h1>
      <p class="text-gray-600 text-sm mb-8">
        Your PayPal checkout was cancelled and no funds were charged. Your order remains saved if
        you would like to retry payment.
      </p>

      <div class="flex flex-col sm:flex-row gap-3 justify-center">
        <router-link
          v-if="orderId"
          :to="`/orders/${orderId}`"
          class="bg-black text-white px-6 py-3 font-bold text-sm hover:bg-gray-800"
        >
          Return to Order
        </router-link>
        <router-link
          to="/orders"
          class="border-2 border-gray-200 text-black px-6 py-3 font-bold text-sm hover:border-black"
        >
          View All Orders
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { paymentsAPI } from '@/services/api'

const route = useRoute()
const orderId = ref(route.query.order_id ? Number(route.query.order_id) : null)

onMounted(async () => {
  if (orderId.value) {
    try {
      await paymentsAPI.cancelPayPalOrder(orderId.value)
    } catch {
      // Ignore if already updated
    }
  }
})
</script>
