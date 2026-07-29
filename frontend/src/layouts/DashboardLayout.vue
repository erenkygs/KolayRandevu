<script setup lang="ts">
import { ref, watch } from "vue";
import { useAuthStore } from "@/stores/auth";
import { useRoute, useRouter } from "vue-router";
import Icon from "@/components/ui/Icon.vue";
import { APP_VERSION } from "@/lib/version";

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();

const sidebarOpen = ref(false);

const navItems = [
  { to: { name: "appointments" }, label: "Randevular", icon: "calendar" },
  { to: { name: "services" }, label: "Hizmetler", icon: "tag" },
  { to: { name: "staff" }, label: "Personel", icon: "scissors" },
  { to: { name: "customers" }, label: "Müşteriler", icon: "users" },
  { to: { name: "packages" }, label: "Paketler", icon: "award" },
  { to: { name: "settings" }, label: "Ayarlar", icon: "sliders" },
];

const initials = (name?: string) =>
  (name ?? "?")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

watch(
  () => route.fullPath,
  () => {
    sidebarOpen.value = false;
  },
);

function handleLogout() {
  auth.logout();
  router.push({ name: "login" });
}
</script>

<template>
  <div class="min-h-screen lg:flex">
    <!-- Mobile top bar -->
    <header class="lg:hidden sticky top-0 z-30 flex items-center gap-3 bg-white/90 backdrop-blur-md border-b border-gray-200 px-4 py-3">
      <button
        type="button"
        class="p-2 -ml-2 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gold-700 transition-colors"
        aria-label="Menüyü aç"
        @click="sidebarOpen = true"
      >
        <Icon name="menu" :size="20" />
      </button>
      <div class="w-8 h-8 rounded-lg bg-gradient-to-br from-gold-400 to-gold-600 shadow-glow flex items-center justify-center text-white font-bold text-sm">
        <Icon name="scissors" :size="15" />
      </div>
      <p class="text-sm font-semibold text-gray-900 truncate">{{ auth.business?.name }}</p>
    </header>

    <!-- Mobile backdrop -->
    <Transition
      enter-active-class="transition-opacity duration-200"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-150"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="sidebarOpen"
        class="lg:hidden fixed inset-0 z-40 bg-gray-900/30 backdrop-blur-sm"
        @click="sidebarOpen = false"
      />
    </Transition>

    <!-- Sidebar -->
    <aside
      class="fixed lg:sticky top-0 left-0 z-50 lg:z-auto h-screen w-72 lg:w-64 lg:flex-shrink-0 bg-white border-r border-gray-200 flex flex-col transition-transform duration-200 ease-out"
      :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'"
    >
      <div class="p-5 flex items-center justify-between gap-3 border-b border-gray-100">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 shadow-glow flex items-center justify-center text-white shrink-0">
            <Icon name="scissors" :size="18" />
          </div>
          <div class="min-w-0">
            <p class="font-display text-base font-semibold text-gray-900 leading-tight">Ustam Randevu</p>
            <p class="text-xs text-gray-500 truncate">{{ auth.business?.name }}</p>
          </div>
        </div>
        <button
          type="button"
          class="lg:hidden p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
          aria-label="Menüyü kapat"
          @click="sidebarOpen = false"
        >
          <Icon name="x" :size="18" />
        </button>
      </div>

      <nav class="px-3 py-4 flex flex-col gap-1 flex-1 overflow-y-auto">
        <router-link
          v-for="item in navItems"
          :key="item.label"
          :to="item.to"
          class="relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors"
          active-class="!text-gold-800 !bg-gold-50"
        >
          <span
            class="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-full bg-gold-500 opacity-0 transition-opacity"
            :class="{ 'opacity-100': route.matched.some((m) => m.name === item.to.name) }"
          />
          <Icon :name="item.icon" :size="18" />
          {{ item.label }}
        </router-link>
      </nav>

      <div class="p-3 border-t border-gray-100">
        <div class="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-50 transition-colors">
          <div class="w-9 h-9 rounded-full bg-gold-50 text-gold-700 ring-1 ring-gold-200 flex items-center justify-center text-xs font-bold shrink-0">
            {{ initials(auth.user?.name) }}
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-sm font-medium text-gray-900 truncate">{{ auth.user?.name }}</p>
            <p class="text-xs text-gray-500 truncate">{{ auth.user?.role === "OWNER" ? "İşletme sahibi" : "Personel" }}</p>
          </div>
          <button
            type="button"
            class="text-gray-400 hover:text-rose-600 transition-colors p-1.5 rounded-md hover:bg-rose-50"
            title="Çıkış yap"
            @click="handleLogout"
          >
            <Icon name="log-out" :size="16" />
          </button>
        </div>
        <p class="text-[11px] text-gray-400 text-center mt-2">v{{ APP_VERSION }}</p>
      </div>
    </aside>

    <main class="relative flex-1 min-w-0 p-4 sm:p-6 lg:p-10 overflow-hidden">
      <div class="fixed top-0 right-0 w-[36rem] h-[36rem] bg-gold-300/[0.12] rounded-full blur-3xl pointer-events-none animate-float-slow" />
      <div class="fixed bottom-0 left-64 w-[30rem] h-[30rem] bg-gold-200/[0.15] rounded-full blur-3xl pointer-events-none animate-float-slow" style="animation-delay: -6s" />
      <div class="max-w-6xl mx-auto animate-fade-in relative">
        <router-view />
      </div>
    </main>
  </div>
</template>
