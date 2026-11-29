<template>
  <div class="max-w-3xl mx-auto">
    <router-link
      to="/admin/products"
      class="inline-flex items-center text-sm font-bold text-gray-700 hover:text-black mb-6"
    >
      ← Back to Products
    </router-link>

    <div class="bg-white border-2 border-black p-6 sm:p-8">
      <h2 class="text-2xl font-extrabold text-black mb-6">
        {{ isEdit ? `Edit Product #${productId}` : 'Create New Product' }}
      </h2>

      <div v-if="loadingInitial" class="py-12 text-center text-gray-500">Loading product...</div>

      <form v-else class="space-y-5" @submit.prevent="handleSubmit">
        <div>
          <label class="block text-sm font-bold text-black mb-1.5">Product Name *</label>
          <input
            v-model.trim="form.name"
            type="text"
            required
            minlength="2"
            maxlength="200"
            class="w-full border-2 border-gray-200 focus:border-black outline-none px-4 py-2.5 text-sm"
          />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label class="block text-sm font-bold text-black mb-1.5">Category *</label>
            <select
              v-model="form.category_id"
              required
              class="w-full border-2 border-gray-200 focus:border-black outline-none px-3 py-2.5 text-sm bg-white"
            >
              <option disabled value="">Select category</option>
              <option v-for="cat in categories" :key="cat.id" :value="cat.id">
                {{ cat.name }}
              </option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-bold text-black mb-1.5">Price (USD) *</label>
            <input
              v-model="form.price"
              type="number"
              step="0.01"
              min="0.01"
              required
              class="w-full border-2 border-gray-200 focus:border-black outline-none px-4 py-2.5 text-sm"
            />
          </div>

          <div>
            <label class="block text-sm font-bold text-black mb-1.5">Stock Quantity *</label>
            <input
              v-model.number="form.stock"
              type="number"
              min="0"
              max="1000000"
              required
              class="w-full border-2 border-gray-200 focus:border-black outline-none px-4 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label class="block text-sm font-bold text-black mb-1.5">Description</label>
          <textarea
            v-model="form.description"
            rows="4"
            maxlength="5000"
            class="w-full border-2 border-gray-200 focus:border-black outline-none p-3 text-sm"
          />
        </div>

        <!-- Image URL + Upload -->
        <div class="border-2 border-gray-100 p-4 space-y-4">
          <label class="block text-sm font-bold text-black">Product Image</label>

          <input
            v-model.trim="form.image_url"
            type="text"
            maxlength="500"
            placeholder="https://images.unsplash.com/..."
            class="w-full border-2 border-gray-200 focus:border-black outline-none px-4 py-2.5 text-sm"
          />

          <div class="flex flex-col sm:flex-row sm:items-center gap-3">
            <label class="inline-block cursor-pointer border-2 border-black px-4 py-2 text-xs font-bold uppercase tracking-wider hover:bg-gray-100">
              {{ uploading ? 'Uploading...' : 'Upload JPEG / PNG / WebP' }}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                class="hidden"
                :disabled="uploading"
                @change="handleFileUpload"
              />
            </label>
            <span class="text-xs text-gray-500">Max 5 MB · Verified by file signature</span>
          </div>

          <div v-if="form.image_url" class="w-32 h-32 bg-gray-100 border border-gray-200">
            <img
              :src="resolveImageUrl(form.image_url)"
              alt="Preview"
              class="w-full h-full object-cover"
            />
          </div>
        </div>

        <label class="inline-flex items-center gap-2.5 font-semibold text-sm text-black">
          <input v-model="form.is_available" type="checkbox" class="w-4 h-4 accent-black" />
          Available for customers in public catalog
        </label>

        <div class="pt-4 flex gap-3">
          <button
            type="submit"
            :disabled="saving"
            class="bg-black text-white px-8 py-3 font-bold text-sm hover:bg-gray-800 disabled:opacity-50"
          >
            {{ saving ? 'Saving...' : isEdit ? 'Update Product' : 'Create Product' }}
          </button>
          <router-link
            to="/admin/products"
            class="border-2 border-gray-200 px-6 py-3 font-bold text-sm text-gray-700 hover:border-black"
          >
            Cancel
          </router-link>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  adminAPI,
  categoriesAPI,
  extractErrorMessage,
  resolveImageUrl,
} from '@/services/api'
import { useToastStore } from '@/stores/toast'

const route = useRoute()
const router = useRouter()
const toastStore = useToastStore()

const productId = computed(() => (route.params.id ? Number(route.params.id) : null))
const isEdit = computed(() => Boolean(productId.value))

const categories = ref([])
const loadingInitial = ref(false)
const saving = ref(false)
const uploading = ref(false)

const form = reactive({
  name: '',
  category_id: '',
  price: '29.99',
  stock: 25,
  description: '',
  image_url: '',
  is_available: true,
})

async function handleFileUpload(event) {
  const file = event.target.files?.[0]
  if (!file) return
  uploading.value = true
  try {
    const resp = await adminAPI.uploadImage(file)
    form.image_url = resp.data.image_url
    toastStore.success('Image uploaded!')
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'Image upload failed'))
  } finally {
    uploading.value = false
    event.target.value = ''
  }
}

async function handleSubmit() {
  if (Number(form.price) <= 0) {
    toastStore.error('Price must be greater than 0.')
    return
  }
  if (form.stock < 0) {
    toastStore.error('Stock cannot be negative.')
    return
  }

  saving.value = true
  try {
    const payload = {
      name: form.name,
      category_id: Number(form.category_id),
      price: String(Number(form.price).toFixed(2)),
      stock: Number(form.stock),
      description: form.description || null,
      image_url: form.image_url || null,
      is_available: Boolean(form.is_available),
    }

    if (isEdit.value) {
      await adminAPI.updateProduct(productId.value, payload)
      toastStore.success('Product updated successfully!')
    } else {
      await adminAPI.createProduct(payload)
      toastStore.success('Product created successfully!')
    }
    router.push('/admin/products')
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'Could not save product'))
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  loadingInitial.value = true
  try {
    const catResp = await categoriesAPI.getAll()
    categories.value = catResp.data
    if (!isEdit.value && categories.value.length > 0) {
      form.category_id = categories.value[0].id
    }

    if (isEdit.value) {
      const prodResp = await adminAPI.getProduct(productId.value)
      const p = prodResp.data
      form.name = p.name
      form.category_id = p.category_id
      form.price = Number(p.price).toFixed(2)
      form.stock = p.stock
      form.description = p.description || ''
      form.image_url = p.image_url || ''
      form.is_available = p.is_available
    }
  } catch (err) {
    toastStore.error(extractErrorMessage(err, 'Failed to load product form'))
  } finally {
    loadingInitial.value = false
  }
})
</script>
