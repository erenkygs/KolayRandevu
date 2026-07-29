<script setup lang="ts">
import Icon from "@/components/ui/Icon.vue";
</script>

<template>
  <div class="min-h-screen flex flex-col items-center justify-center text-center px-4 relative overflow-hidden">
    <div class="absolute -top-40 -left-40 w-[28rem] h-[28rem] bg-gold-200/30 rounded-full blur-3xl animate-float-slow pointer-events-none" />
    <div class="w-14 h-14 rounded-2xl bg-gold-50 text-gold-600 ring-1 ring-gold-200 flex items-center justify-center mb-4 relative">
      <Icon name="inbox" :size="24" />
    </div>
    <p class="font-display text-4xl font-semibold text-gray-900 relative">404</p>
    <p class="text-gray-500 mt-2 relative">Aradığınız sayfa bulunamadı.</p>
    <router-link
      to="/"
      class="mt-6 relative inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-gold-500 to-gold-600 text-white text-sm font-semibold px-4 py-2.5 shadow-glow hover:shadow-glow-lg transition-shadow"
    >
      Ana sayfaya dön
    </router-link>
  </div>
</template>
