import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { productsAPI, categoriesAPI, extractErrorMessage } from '@/services/api'

export const useProductsStore = defineStore('products', () => {
  const products = ref([])
  const categories = ref([])
  const selectedCategory = ref(null)
  const searchQuery = ref('')
  const sortBy = ref('newest')
  const loading = ref(false)
  const error = ref(null)

  const filteredProducts = computed(() => {
    let list = [...products.value]

    if (selectedCategory.value) {
      list = list.filter((p) => p.category_id === selectedCategory.value)
    }

    const q = searchQuery.value.trim().toLowerCase()
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q),
      )
    }

    if (sortBy.value === 'price_asc') {
      list.sort((a, b) => a.price - b.price)
    } else if (sortBy.value === 'price_desc') {
      list.sort((a, b) => b.price - a.price)
    } else if (sortBy.value === 'name_asc') {
      list.sort((a, b) => a.name.localeCompare(b.name))
    }

    return list
  })

  const productsCount = computed(() => filteredProducts.value.length)

  async function fetchProducts(params = {}) {
    loading.value = true
    error.value = null
    try {
      const response = await productsAPI.getAll({ page_size: 100, ...params })
      products.value = response.data.products
    } catch (err) {
      error.value = extractErrorMessage(err, 'Failed to load products')
    } finally {
      loading.value = false
    }
  }

  async function fetchProductById(id) {
    loading.value = true
    error.value = null
    try {
      const response = await productsAPI.getById(id)
      return response.data
    } catch (err) {
      error.value = extractErrorMessage(err, 'Failed to load product')
      throw err
    } finally {
      loading.value = false
    }
  }

  async function fetchCategories() {
    try {
      const response = await categoriesAPI.getAll()
      categories.value = response.data
    } catch (err) {
      console.error('Error fetching categories:', err)
    }
  }

  function setCategory(categoryId) {
    selectedCategory.value = categoryId
  }

  function clearCategoryFilter() {
    selectedCategory.value = null
    searchQuery.value = ''
    sortBy.value = 'newest'
  }

  return {
    products,
    categories,
    selectedCategory,
    searchQuery,
    sortBy,
    loading,
    error,
    filteredProducts,
    productsCount,
    fetchProducts,
    fetchProductById,
    fetchCategories,
    setCategory,
    clearCategoryFilter,
  }
})
