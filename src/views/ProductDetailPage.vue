<template>
  <div class="min-h-screen bg-white">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <button
        type="button"
        class="flex items-center text-gray-600 hover:text-black transition-colors mb-8 font-medium"
        @click="router.push('/')"
      >
        <span class="mr-2">←</span> Back to catalog
      </button>

      <!-- Loading Skeleton -->
      <div v-if="loading" class="grid grid-cols-1 md:grid-cols-2 gap-8 border-2 border-gray-100 p-8 animate-pulse">
        <div class="aspect-square bg-gray-200" />
        <div class="space-y-4">
          <div class="h-4 w-24 bg-gray-200" />
          <div class="h-10 w-3/4 bg-gray-200" />
          <div class="h-8 w-32 bg-gray-200" />
          <div class="h-24 w-full bg-gray-200" />
        </div>
      </div>

      <!-- Error -->
      <div v-else-if="error" class="text-center py-16 border-2 border-gray-200">
        <p class="text-red-600 text-lg font-semibold">{{ error }}</p>
        <button
          type="button"
          class="mt-6 bg-black text-white py-3 px-8 font-semibold hover:bg-gray-900 transition-colors"
          @click="router.push('/')"
        >
          Return to catalog
        </button>
      </div>

      <!-- Product Detail -->
      <div
        v-else-if="product"
        class="bg-white border-2 border-gray-200 overflow-hidden"
      >
        <div class="grid grid-cols-1 md:grid-cols-2 gap-8 p-6 sm:p-8">
          <div class="aspect-square overflow-hidden bg-gray-50">
            <img
              :src="resolvedImage"
              :alt="product.name"
              class="w-full h-full object-cover"
              @error="imgFailed = true"
            />
          </div>

          <div class="flex flex-col">
            <div class="flex items-center justify-between mb-3">
              <span class="text-sm text-gray-500 uppercase tracking-wider font-semibold">
                {{ product.category?.name }}
              </span>
              <span
                :class="[
                  'text-xs font-bold uppercase px-2.5 py-1 border',
                  outOfStock
                    ? 'bg-red-50 text-red-700 border-red-300'
                    : 'bg-green-50 text-green-700 border-green-300',
                ]"
              >
                {{ outOfStock ? 'Out of Stock' : `In Stock (${product.stock})` }}
              </span>
            </div>

            <h1 class="text-3xl sm:text-4xl font-extrabold text-black mb-4">
              {{ product.name }}
            </h1>

            <div class="text-2xl sm:text-3xl font-bold text-black mb-6">
              ${{ Number(product.price).toFixed(2) }}
            </div>

            <div class="mb-8">
              <h2 class="text-lg font-bold text-black mb-2">Description</h2>
              <p class="text-gray-600 leading-relaxed">
                {{ product.description || 'No description available.' }}
              </p>
            </div>

            <div class="mt-auto space-y-4">
              <div v-if="!outOfStock" class="flex items-center gap-4">
                <label class="text-sm font-semibold text-gray-700">Quantity:</label>
                <div class="flex items-center border-2 border-gray-200">
                  <button
                    type="button"
                    class="px-3 py-1.5 hover:bg-gray-100 font-bold"
                    @click="quantity = Math.max(1, quantity - 1)"
                  >
                    −
                  </button>
                  <span class="px-4 py-1.5 font-semibold">{{ quantity }}</span>
                  <button
                    type="button"
                    class="px-3 py-1.5 hover:bg-gray-100 font-bold"
                    @click="quantity = Math.min(product.stock || 99, quantity + 1)"
                  >
                    +
                  </button>
                </div>
              </div>

              <button
                type="button"
                :disabled="adding || outOfStock"
                class="w-full bg-black text-white py-4 px-6 text-lg font-semibold hover:bg-gray-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                @click="handleAddToCart"
              >
                {{ outOfStock ? 'Currently Unavailable' : adding ? 'Adding to cart...' : 'Add to Cart' }}
              </button>

              <transition name="fade">
                <div
                  v-if="showNotification"
                  class="bg-black text-white px-4 py-3 text-center font-medium"
                >
                  ✓ Product added to cart!
                </div>
              </transition>
            </div>

            <div class="mt-8 pt-6 border-t-2 border-gray-100 text-sm text-gray-500 space-y-1">
              <p>Product ID: #{{ product.id }}</p>
              <p v-if="product.created_at">Added: {{ formatDate(product.created_at) }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useProductsStore } from '@/stores/products'
import { useCartStore } from '@/stores/cart'
import { resolveImageUrl } from '@/services/api'

const FALLBACK_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="#f3f4f6"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#9ca3af" font-family="sans-serif" font-size="24">No Image</text></svg>',
  )

const route = useRoute()
const router = useRouter()
const productsStore = useProductsStore()
const cartStore = useCartStore()

const product = ref(null)
const loading = ref(false)
const error = ref(null)
const adding = ref(false)
const quantity = ref(1)
const showNotification = ref(false)
const imgFailed = ref(false)

const outOfStock = computed(
  () => !product.value || product.value.is_available === false || Number(product.value.stock ?? 0) <= 0,
)

const resolvedImage = computed(() => {
  if (imgFailed.value || !product.value?.image_url) return FALLBACK_SVG
  return resolveImageUrl(product.value.image_url)
})

async function loadProduct() {
  loading.value = true
  error.value = null
  try {
    const productId = Number(route.params.id)
    product.value = await productsStore.fetchProductById(productId)
  } catch {
    error.value = 'Product not found'
  } finally {
    loading.value = false
  }
}

async function handleAddToCart() {
  adding.value = true
  const success = await cartStore.addToCart(product.value.id, quantity.value)
  if (success) {
    showNotification.value = true
    setTimeout(() => {
      showNotification.value = false
    }, 3000)
  }
  adding.value = false
}

function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

onMounted(loadProduct)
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
