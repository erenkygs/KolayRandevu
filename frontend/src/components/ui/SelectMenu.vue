<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from "vue";
import Icon from "./Icon.vue";

const props = defineProps<{
  modelValue: string;
  options: { label: string; value: string }[];
  placeholder?: string;
}>();

const emit = defineEmits<{ "update:modelValue": [value: string] }>();

const open = ref(false);
const containerRef = ref<HTMLElement | null>(null);

const selectedLabel = computed(
  () => props.options.find((o) => o.value === props.modelValue)?.label ?? props.placeholder ?? "Seçin",
);

function select(value: string) {
  emit("update:modelValue", value);
  open.value = false;
}

function handleClickOutside(e: MouseEvent) {
  if (containerRef.value && !containerRef.value.contains(e.target as Node)) {
    open.value = false;
  }
}

onMounted(() => document.addEventListener("mousedown", handleClickOutside));
onUnmounted(() => document.removeEventListener("mousedown", handleClickOutside));
</script>

<template>
  <div ref="containerRef" class="relative">
    <button
      type="button"
      class="inline-flex items-center justify-between gap-2 rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 min-w-[9rem] focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow"
      @click="open = !open"
    >
      <span class="truncate">{{ selectedLabel }}</span>
      <Icon name="chevron-down" :size="14" class="text-gray-400 shrink-0 transition-transform" :class="{ 'rotate-180': open }" />
    </button>

    <Transition
      enter-active-class="transition ease-out duration-150"
      enter-from-class="opacity-0 -translate-y-1"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition ease-in duration-100"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="open"
        class="absolute z-30 mt-1.5 w-full min-w-max rounded-lg border border-gray-200 bg-white shadow-card py-1 max-h-64 overflow-auto"
      >
        <button
          v-for="opt in options"
          :key="opt.value"
          type="button"
          class="w-full text-left px-3.5 py-2 text-sm transition-colors whitespace-nowrap"
          :class="opt.value === modelValue ? 'text-gold-800 bg-gold-50 font-semibold' : 'text-gray-700 hover:bg-gray-50'"
          @click="select(opt.value)"
        >
          {{ opt.label }}
        </button>
      </div>
    </Transition>
  </div>
</template>
