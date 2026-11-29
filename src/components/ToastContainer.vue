<template>
  <div
    class="fixed bottom-5 right-5 z-[100] flex flex-col gap-3 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    aria-live="polite"
  >
    <TransitionGroup name="toast">
      <div
        v-for="item in toastStore.toasts"
        :key="item.id"
        :class="[
          'pointer-events-auto border-2 px-4 py-3 shadow-lg flex items-start justify-between gap-3 bg-white',
          item.type === 'error'
            ? 'border-red-600 text-red-900'
            : item.type === 'success'
              ? 'border-black text-black'
              : 'border-gray-800 text-gray-900',
        ]"
      >
        <div class="flex items-start gap-2.5 text-sm font-medium">
          <span v-if="item.type === 'success'" class="font-bold text-green-600">✓</span>
          <span v-else-if="item.type === 'error'" class="font-bold text-red-600">!</span>
          <span v-else class="font-bold text-black">i</span>
          <span>{{ item.message }}</span>
        </div>
        <button
          type="button"
          class="text-gray-400 hover:text-black font-bold leading-none"
          @click="toastStore.dismiss(item.id)"
        >
          ×
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<script setup>
import { useToastStore } from '@/stores/toast'

const toastStore = useToastStore()
</script>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.22s ease;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(10px);
}
</style>
