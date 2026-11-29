<template>
  <div class="min-h-[75vh] bg-white flex items-center justify-center px-4 py-12">
    <div class="max-w-lg w-full border-2 border-black p-8 text-center bg-white">
      <div v-if="capturing" class="py-8">
        <div class="inline-block animate-spin rounded-full h-12 w-12 border-b-4 border-black mb-4" />
        <h1 class="text-2xl font-extrabold text-black mb-2">Verifying Payment with PayPal...</h1>
        <p class="text-sm text-gray-500">
          Please do not close this window while our server confirms your Sandbox transaction.
        </p>
      </div>

      <div v-else-if="capturedOrder">
        <div class="w-14 h-14 bg-black text-white flex items-center justify-center mx-auto mb-5 text-2xl font-bold">
          ✓
        </div>
        <h1 class="text-3xl font-extrabold text-black mb-2">Payment Confirmed!</h1>
        <p class="text-gray-600 text-sm mb-6">
          Order <strong>{{ capturedOrder.order_number }}</strong> has been verified and marked as
          <strong>PAID</strong> ({{ capturedOrder.currency }}
          ${{ Number(capturedOrder.total_amount).toFixed(2) }}).
        </p>

        <div
          v-if="captureId"
          class="bg-gray-50 border border-gray-200 px-4 py-3 text-xs text-gray-600 mb-6"
        >
          PayPal Capture ID: <span class="font-mono font-semibold text-black">{{ captureId }}</span>
        </div>

        <div class="flex flex-col sm:flex-row gap-3 justify-center">
          <router-link
            :to="`/orders/${capturedOrder.id}`"
            class="bg-black text-white px-6 py-3 font-bold text-sm hover:bg-gray-800"
          >
            View Order Receipt
          </router-link>
          <router-link
            to="/"
            class="border-2 border-gray-200 text-black px-6 py-3 font-bold text-sm hover:border-black"
          >
            Continue Shopping
          </router-link>
        </div>
      </div>

      <div v-else>
        <div class="w-14 h-14 bg-red-600 text-white flex items-center justify-center mx-auto mb-5 text-2xl font-bold">
          !
        </div>
        <h1 class="text-2xl font-extrabold text-black mb-2">Payment Could Not Be Verified</h1>
        <p class="text-red-700 text-sm mb-6">{{ errorMsg }}</p>

        <div class="flex flex-col sm:flex-row gap-3 justify-center">
          <router-link
            v-if="orderId"
            :to="`/orders/${orderId}`"
            class="bg-black text-white px-6 py-3 font-bold text-sm hover:bg-gray-800"
          >
            Return to Order &amp; Retry
          </router-link>
          <router-link
            to="/orders"
            class="border-2 border-gray-200 text-black px-6 py-3 font-bold text-sm hover:border-black"
          >
            My Purchases
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { paymentsAPI, extractErrorMessage } from '@/services/api'
import { useToastStore } from '@/stores/toast'

const route = useRoute()
const toastStore = useToastStore()

const capturing = ref(true)
const capturedOrder = ref(null)
const captureId = ref(null)
const errorMsg = ref('')
const orderId = ref(route.query.order_id ? Number(route.query.order_id) : null)

onMounted(async () => {
  const paypalToken = typeof route.query.token === 'string' ? route.query.token : null
  if (!orderId.value) {
    errorMsg.value = 'Missing order reference in payment return URL.'
    capturing.value = false
    return
  }

  try {
    const resp = await paymentsAPI.capturePayPalOrder(orderId.value, paypalToken)
    capturedOrder.value = resp.data.order
    captureId.value = resp.data.paypal_capture_id
    toastStore.success('Payment verified successfully!')
  } catch (err) {
    errorMsg.value = extractErrorMessage(err, 'PayPal payment capture failed.')
  } finally {
    capturing.value = false
  }
})
</script>
