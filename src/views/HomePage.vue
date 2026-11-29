<template>
  <div class="min-h-screen bg-white">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- Page Title + Search & Sort Controls -->
      <div class="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 class="text-3xl sm:text-4xl font-extrabold text-black mb-2">Product Catalog</h1>
          <p class="text-gray-500">Discover our curated collection</p>
        </div>

        <div class="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <input
            v-model="productsStore.searchQuery"
            type="search"
            placeholder="Search products..."
            class="w-full sm:w-64 border-2 border-gray-200 focus:border-black outline-none px-4 py-2.5 text-sm text-black bg-white transition-colors"
          />
          <select
            v-model="productsStore.sortBy"
            class="border-2 border-gray-200 focus:border-black outline-none px-4 py-2.5 text-sm text-black bg-white font-medium"
          >
            <option value="newest">Sort: Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="name_asc">Name: A–Z</option>
          </select>
        </div>
      </div>

      <div class="flex flex-col lg:flex-row gap-8">
        <!-- Category Sidebar -->
        <aside class="w-full lg:w-64 flex-shrink-0">
          <CategoryFilter />
        </aside>

        <!-- Main Grid -->
        <main class="flex-grow">
          <div class="mb-6 flex items-center justify-between">
            <p class="text-gray-700">
              <span class="font-bold">{{ productsStore.productsCount }}</span>
              {{ productsStore.productsCount === 1 ? 'product' : 'products' }} found
            </p>

            <button
              v-if="productsStore.selectedCategory || productsStore.searchQuery"
              type="button"
              class="text-sm text-gray-600 hover:text-black transition-colors font-semibold underline"
              @click="productsStore.clearCategoryFilter"
            >
              Reset filters
            </button>
          </div>

          <!-- Skeleton Loading State -->
          <div
            v-if="productsStore.loading"
            class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            <div
              v-for="n in 6"
              :key="n"
              class="border-2 border-gray-100 rounded-lg overflow-hidden animate-pulse"
            >
              <div class="aspect-square bg-gray-200" />
              <div class="p-4 space-y-3">
                <div class="h-3 w-20 bg-gray-200 rounded" />
                <div class="h-5 w-3/4 bg-gray-200 rounded" />
                <div class="h-7 w-24 bg-gray-200 rounded" />
                <div class="h-11 w-full bg-gray-200 rounded-lg" />
              </div>
            </div>
          </div>

          <!-- Error State -->
          <div
            v-else-if="productsStore.error"
            class="border-2 border-red-200 bg-red-50 p-8 text-center"
          >
            <p class="text-red-700 font-semibold mb-4">{{ productsStore.error }}</p>
            <button
              type="button"
              class="bg-black text-white px-6 py-2.5 text-sm font-semibold hover:bg-gray-800"
              @click="productsStore.fetchProducts()"
            >
              Retry
            </button>
          </div>

          <!-- Products Grid -->
          <div
            v-else-if="productsStore.filteredProducts.length > 0"
            class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            <ProductCard
              v-for="product in productsStore.filteredProducts"
              :key="product.id"
              :product="product"
            />
          </div>

          <!-- Empty State -->
          <div v-else class="border-2 border-gray-100 text-center py-16 px-4">
            <p class="text-gray-600 text-lg font-semibold mb-2">No matching products found</p>
            <p class="text-gray-400 text-sm mb-6">Try clearing your search or category filter.</p>
            <button
              type="button"
              class="bg-black text-white px-6 py-2.5 text-sm font-semibold hover:bg-gray-800"
              @click="productsStore.clearCategoryFilter"
            >
              View all products
            </button>
          </div>
        </main>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useProductsStore } from '@/stores/products'
import ProductCard from '@/components/ProductCard.vue'
import CategoryFilter from '@/components/CategoryFilter.vue'

const productsStore = useProductsStore()

onMounted(async () => {
  await Promise.all([productsStore.fetchProducts(), productsStore.fetchCategories()])
})
</script>
