<template>
  <div
    class="bg-white border-2 border-gray-200 rounded-lg overflow-hidden hover:border-black transition-all duration-300 hover:shadow-lg flex flex-col"
  >
    <!-- Product Image -->
    <router-link :to="`/product/${product.id}`" class="relative block">
      <div class="aspect-square overflow-hidden bg-gray-100">
        <img
          :src="resolvedImage"
          :alt="product.name"
          class="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
          @error="handleImageError"
        />
      </div>
      <span
        v-if="outOfStock"
        class="absolute top-3 right-3 bg-red-600 text-white text-xs font-bold uppercase px-2.5 py-1"
      >
        Out of Stock
      </span>
      <span
        v-else-if="product.stock <= 5"
        class="absolute top-3 right-3 bg-amber-500 text-white text-xs font-bold uppercase px-2.5 py-1"
      >
        Only {{ product.stock }} left
      </span>
    </router-link>

    <!-- Product Info -->
    <div class="p-4 flex flex-col flex-grow">
      <div class="text-xs text-gray-500 uppercase tracking-wide mb-2">
        {{ product.category?.name || 'Catalog' }}
      </div>

      <router-link :to="`/product/${product.id}`">
        <h3 class="text-lg font-semibold text-black mb-2 hover:text-gray-700 transition-colors">
          {{ product.name }}
        </h3>
      </router-link>

      <p class="text-2xl font-bold text-black mb-4 mt-auto">
        ${{ Number(product.price).toFixed(2) }}
      </p>

      <button
        type="button"
        :disabled="adding || outOfStock"
        class="w-full bg-black text-white py-3 px-4 rounded-lg hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
        @click="handleAddToCart"
      >
        {{ outOfStock ? 'Out of Stock' : adding ? 'Adding...' : 'Add to Cart' }}
      </button>

      <transition name="fade">
        <div v-if="showNotification" class="mt-2 text-sm text-green-600 text-center font-medium">
          ✓ Added to cart!
        </div>
      </transition>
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
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="#f3f4f6"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#9ca3af" font-family="sans-serif" font-size="20">No Image</text></svg>',
  )

const props = defineProps({
  product: {
    type: Object,
    required: true,
  },
})

const cartStore = useCartStore()
const adding = ref(false)
const showNotification = ref(false)
const imgFailed = ref(false)

const outOfStock = computed(
  () => props.product.is_available === false || Number(props.product.stock ?? 1) <= 0,
)

const resolvedImage = computed(() => {
  if (imgFailed.value || !props.product.image_url) return FALLBACK_SVG
  return resolveImageUrl(props.product.image_url)
})

async function handleAddToCart() {
  adding.value = true
  const success = await cartStore.addToCart(props.product.id, 1)
  if (success) {
    showNotification.value = true
    setTimeout(() => {
      showNotification.value = false
    }, 2000)
  }
  adding.value = false
}

function handleImageError() {
  imgFailed.value = true
}
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
