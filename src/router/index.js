import { createRouter, createWebHistory } from 'vue-router'
import HomePage from '@/views/HomePage.vue'
import ProductDetailPage from '@/views/ProductDetailPage.vue'
import CartPage from '@/views/CartPage.vue'
import LoginPage from '@/views/LoginPage.vue'
import RegisterPage from '@/views/RegisterPage.vue'
import VerifyEmailPage from '@/views/VerifyEmailPage.vue'
import ProfilePage from '@/views/ProfilePage.vue'
import OrdersHistoryPage from '@/views/OrdersHistoryPage.vue'
import OrderDetailPage from '@/views/OrderDetailPage.vue'
import PaymentSuccessPage from '@/views/PaymentSuccessPage.vue'
import PaymentCancelPage from '@/views/PaymentCancelPage.vue'

import AdminLayout from '@/views/admin/AdminLayout.vue'
import AdminDashboardPage from '@/views/admin/AdminDashboardPage.vue'
import AdminUsersPage from '@/views/admin/AdminUsersPage.vue'
import AdminUserDetailPage from '@/views/admin/AdminUserDetailPage.vue'
import AdminProductsPage from '@/views/admin/AdminProductsPage.vue'
import AdminProductFormPage from '@/views/admin/AdminProductFormPage.vue'
import AdminOrdersPage from '@/views/admin/AdminOrdersPage.vue'
import AdminOrderDetailPage from '@/views/admin/AdminOrderDetailPage.vue'

import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'

export const routes = [
  {
    path: '/',
    name: 'home',
    component: HomePage,
    meta: { title: 'Catalog — FastAPI Shop' },
  },
  {
    path: '/product/:id',
    name: 'product-detail',
    component: ProductDetailPage,
    meta: { title: 'Product Details — FastAPI Shop' },
  },
  {
    path: '/cart',
    name: 'cart',
    component: CartPage,
    meta: { title: 'Shopping Cart — FastAPI Shop' },
  },
  {
    path: '/login',
    name: 'login',
    component: LoginPage,
    meta: { title: 'Sign In — FastAPI Shop', guestOnly: true },
  },
  {
    path: '/register',
    name: 'register',
    component: RegisterPage,
    meta: { title: 'Create Account — FastAPI Shop', guestOnly: true },
  },
  {
    path: '/verify-email',
    name: 'verify-email',
    component: VerifyEmailPage,
    meta: { title: 'Verify Email — FastAPI Shop' },
  },
  {
    path: '/profile',
    name: 'profile',
    component: ProfilePage,
    meta: { title: 'My Profile — FastAPI Shop', requiresAuth: true },
  },
  {
    path: '/orders',
    name: 'orders-history',
    component: OrdersHistoryPage,
    meta: { title: 'My Purchases — FastAPI Shop', requiresAuth: true },
  },
  {
    path: '/orders/:id',
    name: 'order-detail',
    component: OrderDetailPage,
    meta: { title: 'Order Details — FastAPI Shop', requiresAuth: true },
  },
  {
    path: '/payment/success',
    name: 'payment-success',
    component: PaymentSuccessPage,
    meta: { title: 'Payment Confirmation — FastAPI Shop', requiresAuth: true },
  },
  {
    path: '/payment/cancel',
    name: 'payment-cancel',
    component: PaymentCancelPage,
    meta: { title: 'Payment Cancelled — FastAPI Shop', requiresAuth: true },
  },
  {
    path: '/admin',
    component: AdminLayout,
    meta: { requiresAuth: true, requiresAdmin: true },
    children: [
      {
        path: '',
        name: 'admin-dashboard',
        component: AdminDashboardPage,
        meta: { title: 'CRM Dashboard — FastAPI Shop', requiresAuth: true, requiresAdmin: true },
      },
      {
        path: 'users',
        name: 'admin-users',
        component: AdminUsersPage,
        meta: { title: 'Manage Users — CRM', requiresAuth: true, requiresAdmin: true },
      },
      {
        path: 'users/:id',
        name: 'admin-user-detail',
        component: AdminUserDetailPage,
        meta: { title: 'Customer Profile — CRM', requiresAuth: true, requiresAdmin: true },
      },
      {
        path: 'products',
        name: 'admin-products',
        component: AdminProductsPage,
        meta: { title: 'Manage Products — CRM', requiresAuth: true, requiresAdmin: true },
      },
      {
        path: 'products/new',
        name: 'admin-product-create',
        component: AdminProductFormPage,
        meta: { title: 'New Product — CRM', requiresAuth: true, requiresAdmin: true },
      },
      {
        path: 'products/:id/edit',
        name: 'admin-product-edit',
        component: AdminProductFormPage,
        meta: { title: 'Edit Product — CRM', requiresAuth: true, requiresAdmin: true },
      },
      {
        path: 'orders',
        name: 'admin-orders',
        component: AdminOrdersPage,
        meta: { title: 'Manage Orders — CRM', requiresAuth: true, requiresAdmin: true },
      },
      {
        path: 'orders/:id',
        name: 'admin-order-detail',
        component: AdminOrderDetailPage,
        meta: { title: 'Order Details — CRM', requiresAuth: true, requiresAdmin: true },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(_to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    return { top: 0 }
  },
})

router.beforeEach(async (to) => {
  document.title = to.meta.title || 'FastAPI Shop'
  const authStore = useAuthStore()
  if (!authStore.initialized) {
    await authStore.initAuth()
  }

  if (to.meta.guestOnly && authStore.isAuthenticated) {
    return authStore.isAdmin ? { path: '/admin' } : { path: '/' }
  }

  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return {
      name: 'login',
      query: { redirect: to.fullPath },
    }
  }

  if (to.meta.requiresAdmin && !authStore.isAdmin) {
    const toastStore = useToastStore()
    toastStore.error('Administrator access required.')
    return { path: '/' }
  }

  return true
})

export default router
