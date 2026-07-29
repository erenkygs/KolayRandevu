<script setup lang="ts">
defineProps<{ title: string; subtitle?: string }>();
</script>

<template>
  <div class="flex items-start justify-between mb-7 gap-4 flex-wrap">
    <div>
      <h1 class="font-display text-3xl font-semibold text-gray-900 tracking-tight">{{ title }}</h1>
      <p v-if="subtitle" class="text-sm text-gray-500 mt-1.5">{{ subtitle }}</p>
    </div>
    <div class="flex items-center gap-2 flex-wrap">
      <slot />
    </div>
  </div>
</template>
