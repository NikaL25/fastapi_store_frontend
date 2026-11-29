<template>
  <div
    class="bg-white border-2 border-gray-100 rounded-none p-5 sm:p-6 shadow-sm hover:border-gray-300 transition-colors"
  >
    <div class="flex flex-col sm:flex-row gap-5">
      <!-- Image -->
      <router-link :to="`/product/${item.product_id}`" class="w-24 h-24 flex-shrink-0 bg-gray-100">
        <img
          :src="resolvedImage"
          :alt="item.name"
          class="w-full h-full object-cover"
          @error="imgFailed = true"
        />
      </router-link>

      <!-- Info -->
      <div class="flex-grow">
        <router-link :to="`/product/${item.product_id}`">
          <h3 class="text-lg font-bold text-black mb-1 hover:underline">
            {{ item.name }}
          </h3>
        </router-link>
        <p class="text-gray-600 text-sm mb-3">${{ Number(item.price).toFixed(2) }} each</p>

        <div class="flex items-center gap-4">
          <div class="flex items-center border-2 border-gray-200 text-black">
            <button
              type="button"
              :disabled="updating"
              class="px-3 py-1.5 hover:bg-gray-100 transition-colors disabled:opacity-50"
              aria-label="Decrease quantity"
              @click="decreaseQuantity"
            >
              −
            </button>

            <span class="px-4 py-1.5 font-semibold min-w-[40px] text-center">
              {{ item.quantity }}
            </span>

            <button
              type="button"
              :disabled="updating || (item.stock && item.quantity >= item.stock)"
              class="px-3 py-1.5 hover:bg-gray-100 transition-colors disabled:opacity-50"
              aria-label="Increase quantity"
              @click="increaseQuantity"
            >
              +
            </button>
          </div>

          <button
            type="button"
            :disabled="updating"
            class="text-sm text-red-600 hover:text-red-700 font-medium transition-colors disabled:opacity-50"
            @click="handleRemove"
          >
            Remove
          </button>
        </div>
      </div>

      <!-- Subtotal -->
      <div class="sm:text-right">
        <p class="text-xl font-bold text-black">${{ Number(item.subtotal).toFixed(2) }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useCartStore } from '@/stores/cart'
import { resolveImageUrl } from '@/services/api'

const FALLBACK_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="#f3f4f6"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#9ca3af" font-family="sans-serif" font-size="12">No Image</text></svg>',
  )

const props = defineProps({
  item: {
    type: Object,
    required: true,
  },
})

const cartStore = useCartStore()
const updating = ref(false)
const imgFailed = ref(false)

const resolvedImage = computed(() => {
  if (imgFailed.value || !props.item.image_url) return FALLBACK_SVG
  return resolveImageUrl(props.item.image_url)
})

async function increaseQuantity() {
  updating.value = true
  await cartStore.updateQuantity(props.item.product_id, props.item.quantity + 1)
  updating.value = false
}

async function decreaseQuantity() {
  updating.value = true
  if (props.item.quantity > 1) {
    await cartStore.updateQuantity(props.item.product_id, props.item.quantity - 1)
  } else {
    await cartStore.removeFromCart(props.item.product_id)
  }
  updating.value = false
}

async function handleRemove() {
  updating.value = true
  await cartStore.removeFromCart(props.item.product_id)
  updating.value = false
}
</script>
