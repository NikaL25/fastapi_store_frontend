<template>
  <span
    :class="[
      'inline-flex items-center px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider border',
      badgeClass,
    ]"
  >
    {{ label || value }}
  </span>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  value: { type: String, required: true },
  label: { type: String, default: '' },
})

const badgeClass = computed(() => {
  switch ((props.value || '').toUpperCase()) {
    case 'PAID':
    case 'COMPLETED':
    case 'ACTIVE':
      return 'bg-green-50 text-green-700 border-green-300'
    case 'PROCESSING':
      return 'bg-blue-50 text-blue-700 border-blue-300'
    case 'PENDING':
      return 'bg-amber-50 text-amber-800 border-amber-300'
    case 'CANCELLED':
    case 'FAILED':
    case 'DELETED':
      return 'bg-red-50 text-red-700 border-red-300'
    case 'REFUNDED':
      return 'bg-purple-50 text-purple-700 border-purple-300'
    case 'ADMIN':
      return 'bg-black text-white border-black'
    default:
      return 'bg-gray-100 text-gray-700 border-gray-300'
  }
})
</script>
