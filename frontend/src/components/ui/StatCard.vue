<script setup lang="ts">
import Icon from "./Icon.vue";

withDefaults(
  defineProps<{
    icon: string;
    label: string;
    value: string | number;
    accent?: "gold" | "emerald" | "sky" | "rose";
  }>(),
  { accent: "gold" },
);

const accentClasses: Record<string, string> = {
  gold: "from-gold-400 to-gold-600 text-white",
  emerald: "from-emerald-400 to-emerald-600 text-white",
  sky: "from-sky-400 to-sky-600 text-white",
  rose: "from-rose-400 to-rose-600 text-white",
};
</script>

<template>
  <div class="relative overflow-hidden bg-white border border-gray-200 rounded-2xl p-5 shadow-soft">
    <div
      class="absolute -top-6 -right-6 w-20 h-20 rounded-full blur-2xl opacity-25 bg-gradient-to-br"
      :class="accentClasses[accent]"
    />
    <div class="relative flex items-center gap-3">
      <div class="w-10 h-10 rounded-xl bg-gradient-to-br flex items-center justify-center shrink-0" :class="accentClasses[accent]">
        <Icon :name="icon" :size="18" />
      </div>
      <div class="min-w-0">
        <p class="font-display text-2xl font-semibold text-gray-900 leading-none">{{ value }}</p>
        <p class="text-xs text-gray-500 mt-1.5 truncate">{{ label }}</p>
      </div>
    </div>
  </div>
</template>
