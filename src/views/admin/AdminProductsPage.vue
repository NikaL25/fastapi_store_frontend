<template>
  <div class="space-y-8">
    <!-- Top Controls -->
    <div class="bg-white border-2 border-gray-200 p-5 flex flex-col md:flex-row gap-4 md:items-center justify-between">
      <div class="flex flex-col sm:flex-row gap-3 flex-grow">
        <input
          v-model.trim="search"
          type="search"
          placeholder="Search products..."
          class="border-2 border-gray-200 focus:border-black outline-none px-4 py-2 text-sm w-full sm:w-64"
          @keyup.enter="loadProducts"
        />
        <select
          v-model="selectedCategory"
          class="border-2 border-gray-200 focus:border-black outline-none px-4 py-2 text-sm bg-white"
          @change="loadProducts"
        >
          <option value="">All Categories</option>
          <option v-for="cat in categories" :key="cat.id" :value="cat.id">
            {{ cat.name }}
          </option>
        </select>
        <button
          type="button"
          class="border-2 border-black px-4 py-2 text-sm font-bold hover:bg-gray-100"
          @click="loadProducts"
        >
          Filter
        </button>
      </div>

      <router-link
        to="/admin/products/new"
        class="bg-black text-white px-5 py-2.5 text-sm font-bold hover:bg-gray-800 text-center"
      >
        + Add New Product
      </router-link>
    </div>

    <!-- Products Table -->
    <div class="bg-white border-2 border-gray-200 overflow-x-auto">
      <div v-if="loading" class="p-12 text-center text-gray-500">Loading catalog...</div>
      <div v-else-if="products.length === 0" class="p-12 text-center text-gray-500">
        No products found.
      </div>
      <table v-else class="w-full text-left border-collapse">
        <thead>
          <tr class="border-b-2 border-gray-200 bg-gray-50 text-xs font-extrabold uppercase tracking-wider text-gray-600">
            <th class="py-3.5 px-4">Product</th>
            <th class="py-3.5 px-4">Category</th>
            <th class="py-3.5 px-4">Price</th>
            <th class="py-3.5 px-4">Stock</th>
            <th class="py-3.5 px-4">Availability</th>
            <th class="py-3.5 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-100 text-sm">
          <tr v-for="prod in products" :key="prod.id" class="hover:bg-gray-50">
            <td class="py-3.5 px-4 flex items-center gap-3">
              <img
                :src="resolveImg(prod.image_url)"
                :alt="prod.name"
                class="w-12 h-12 object-cover bg-gray-100 flex-shrink-0"
              />
              <div>
                <p class="font-bold text-black">{{ prod.name }}</p>
                <p class="text-xs text-gray-400">ID #{{ prod.id }}</p>
              </div>
            </td>
            <td class="py-3.5 px-4 text-gray-700">{{ prod.category?.name }}</td>
            <td class="py-3.5 px-4 font-extrabold text-black">
              ${{ Number(prod.price).toFixed(2) }}
            </td>
            <td class="py-3.5 px-4 font-semibold" :class="prod.stock <= 0 ? 'text-red-600' : 'text-black'">
              {{ prod.stock }}
            </td>
            <td class="py-3.5 px-4">
              <StatusBadge
                :value="prod.is_available ? 'ACTIVE' : 'CANCELLED'"
                :label="prod.is_available ? 'Available' : 'Hidden'"
              />
            </td>
            <td class="py-3.5 px-4 text-right space-x-3 whitespace-nowrap">
              <router-link
                :to="`/admin/products/${prod.id}/edit`"
                class="text-xs font-bold text-black underline"
              >
                Edit
              </router-link>
              <button
                type="button"
                class="text-xs font-bold text-red-600 hover:underline"
                @click="targetProduct = prod"
              >
                Delete
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Categories Manager Section -->
    <div class="bg-white border-2 border-gray-200 p-6">
      <h2 class="text-lg font-extrabold text-black mb-4">Manage Categories</h2>

      <form class="flex flex-col sm:flex-row gap-3 mb-6" @submit.prevent="handleCreateCategory">
        <input
          v-model.trim="newCatName"
          type="text"
          required
          minlength="2"
          placeholder="Category name (e.g. Accessories)"
          class="border-2 border-gray-200 focus:border-black outline-none px-4 py-2 text-sm flex-grow"
          @input="autoSlug"
        />
        <input
          v-model.trim="newCatSlug"
          type="text"
          required
          minlength="2"
          placeholder="slug (e.g. accessories)"
          class="border-2 border-gray-200 focus:border-black outline-none px-4 py-2 text-sm sm:w-56"
        />
        <button
          type="submit"
          :disabled="creatingCat"
          class="bg-black text-white px-5 py-2 text-sm font-bold hover:bg-gray-800 disabled:opacity-50"
        >
          Add Category
        </button>
      </form>

      <div class="flex flex-wrap gap-2">
        <div
          v-for="cat in categories"
          :key="cat.id"
          class="inline-flex items-center gap-2 border-2 border-gray-200 px-3 py-1.5 text-sm"
        >
          <span class="font-bold text-black">{{ cat.name }}</span>
          <span class="text-xs text-gray-400">({{ cat.slug }})</span>
          <button
            type="button"
            class="text-red-600 hover:text-red-800 font-bold ml-1"
            title="Delete empty category"
            @click="handleDeleteCategory(cat)"
          >
            ×
          </button>
        </div>
      </div>
    </div>

    <ConfirmModal
      :open="Boolean(targetProduct)"
      title="Delete Product"
      :message="`Delete '${targetProduct?.name}' from the catalog? Past customer order records will remain preserved.`"
      confirm-text="Delete Product"
      danger
      :loading="deleting"
      @cancel="targetProduct = null"
      @confirm="confirmDeleteProduct"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import {
  adminAPI,
  categoriesAPI,
  extractErrorMessage,
  resolveImageUrl,
} from '@/services/api'
import { useToastStore } from '@/stores/toast'
import StatusBadge from '@/components/StatusBadge.vue'
import ConfirmModal from '@/components/ConfirmModal.vue'

const FALLBACK_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#f3f4f6"/></svg>',
  )

const toastStore = useToastStore()
const products = ref([])
const categories = ref([])
const loading = ref(true)
const search = ref('')
const selectedCategory = ref('')
const targetProduct = ref(null)
const deleting = ref(false)

const newCatName = ref('')
const newCatSlug = ref('')
const creatingCat = ref(false)

function resolveImg(url) {
  return url ? resolveImageUrl(url) : FALLBACK_SVG
}

function autoSlug() {
  newCatSlug.value = newCatName.value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

async function loadCategories() {
  const resp = await categoriesAPI.getAll()
  categories.value = resp.data
}

async function loadProducts() {
  loading.value = true
  try {
    const params = { page_size: 100 }
    if (search.value) params.search = search.value
    if (selectedCategory.value) params.category_id = Number(selectedCategory.value)
    const resp = await adminAPI.getProducts(params)
    products.value = resp.data.products
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'Failed to load products'))
  } finally {
    loading.value = false
  }
}

async function confirmDeleteProduct() {
  if (!targetProduct.value) return
  deleting.value = true
  try {
    await adminAPI.deleteProduct(targetProduct.value.id)
    toastStore.success('Product deleted.')
    targetProduct.value = null
    await loadProducts()
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'Could not delete product'))
  } finally {
    deleting.value = false
  }
}

async function handleCreateCategory() {
  creatingCat.value = true
  try {
    await adminAPI.createCategory({ name: newCatName.value, slug: newCatSlug.value })
    newCatName.value = ''
    newCatSlug.value = ''
    toastStore.success('Category created.')
    await loadCategories()
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'Failed to create category'))
  } finally {
    creatingCat.value = false
  }
}

async function handleDeleteCategory(cat) {
  try {
    await adminAPI.deleteCategory(cat.id)
    toastStore.info(`Category '${cat.name}' deleted.`)
    await loadCategories()
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'Cannot delete category'))
  }
}

onMounted(async () => {
  await Promise.all([loadCategories(), loadProducts()])
})
</script>
