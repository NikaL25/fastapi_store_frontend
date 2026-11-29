<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 px-4"
      @click.self="$emit('cancel')"
    >
      <div class="bg-white border-2 border-black max-w-md w-full p-6 shadow-xl">
        <h3 class="text-xl font-extrabold text-black mb-2">{{ title }}</h3>
        <p class="text-gray-600 text-sm leading-relaxed mb-6">{{ message }}</p>

        <div class="flex justify-end gap-3">
          <button
            type="button"
            class="px-4 py-2.5 border-2 border-gray-200 text-gray-800 font-semibold hover:border-black transition-colors"
            :disabled="loading"
            @click="$emit('cancel')"
          >
            {{ cancelText }}
          </button>
          <button
            type="button"
            :class="[
              'px-5 py-2.5 font-semibold text-white transition-colors disabled:opacity-50',
              danger ? 'bg-red-600 hover:bg-red-700' : 'bg-black hover:bg-gray-800',
            ]"
            :disabled="loading"
            @click="$emit('confirm')"
          >
            {{ loading ? 'Please wait...' : confirmText }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: 'Confirm Action' },
  message: { type: String, default: 'Are you sure you want to proceed?' },
  confirmText: { type: String, default: 'Confirm' },
  cancelText: { type: String, default: 'Cancel' },
  danger: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
})

defineEmits(['confirm', 'cancel'])
</script>
