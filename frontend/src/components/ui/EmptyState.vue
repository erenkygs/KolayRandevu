<script setup lang="ts">
import Icon from "./Icon.vue";

defineProps<{ icon: string; title: string; description?: string }>();
</script>

<template>
  <div class="flex flex-col items-center justify-center text-center py-16 px-6 bg-white/60 border border-dashed border-gray-300 rounded-2xl">
    <div class="w-12 h-12 rounded-full bg-gold-50 text-gold-600 ring-1 ring-gold-200 flex items-center justify-center mb-4">
      <Icon :name="icon" :size="22" />
    </div>
    <p class="text-sm font-medium text-gray-900">{{ title }}</p>
    <p v-if="description" class="text-sm text-gray-500 mt-1 max-w-xs">{{ description }}</p>
    <div v-if="$slots.action" class="mt-4">
      <slot name="action" />
    </div>
  </div>
</template>
