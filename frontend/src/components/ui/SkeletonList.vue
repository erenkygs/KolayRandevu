<script setup lang="ts">
withDefaults(defineProps<{ rows?: number }>(), { rows: 3 });
</script>

<template>
  <div class="space-y-3">
    <div
      v-for="i in rows"
      :key="i"
      class="h-[68px] rounded-xl bg-gradient-to-r from-gray-100 via-gray-50 to-gray-100 bg-[length:200%_100%] animate-shimmer border border-gray-100"
    />
  </div>
</template>
