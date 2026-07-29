import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/stores/auth";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", redirect: "/dashboard" },
    {
      path: "/login",
      name: "login",
      component: () => import("@/views/auth/LoginView.vue"),
      meta: { public: true },
    },
    {
      path: "/register",
      name: "register",
      component: () => import("@/views/auth/RegisterView.vue"),
      meta: { public: true },
    },
    {
      path: "/b/:slug",
      name: "public-booking",
      component: () => import("@/views/public/BookingView.vue"),
      meta: { public: true },
    },
    {
      path: "/dashboard",
      component: () => import("@/layouts/DashboardLayout.vue"),
      meta: { requiresAuth: true },
      children: [
        { path: "", name: "appointments", component: () => import("@/views/dashboard/AppointmentsView.vue") },
        { path: "services", name: "services", component: () => import("@/views/dashboard/ServicesView.vue") },
        { path: "staff", name: "staff", component: () => import("@/views/dashboard/StaffView.vue") },
        { path: "customers", name: "customers", component: () => import("@/views/dashboard/CustomersView.vue") },
        { path: "packages", name: "packages", component: () => import("@/views/dashboard/PackagesView.vue") },
        { path: "settings", name: "settings", component: () => import("@/views/dashboard/SettingsView.vue") },
      ],
    },
    {
      path: "/:pathMatch(.*)*",
      name: "not-found",
      component: () => import("@/views/NotFoundView.vue"),
      meta: { public: true },
    },
  ],
});

router.beforeEach((to) => {
  const auth = useAuthStore();

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: "login", query: { redirect: to.fullPath } };
  }
  if ((to.name === "login" || to.name === "register") && auth.isAuthenticated) {
    return { name: "appointments" };
  }
  return true;
});

export default router;
