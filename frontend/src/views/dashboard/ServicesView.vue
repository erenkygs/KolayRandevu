<script setup lang="ts">
import { ref, onMounted, reactive } from "vue";
import { api } from "@/lib/api";
import type { Service } from "@/types";
import { useAuthStore } from "@/stores/auth";
import Icon from "@/components/ui/Icon.vue";
import PageHeader from "@/components/ui/PageHeader.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import SkeletonList from "@/components/ui/SkeletonList.vue";

const auth = useAuthStore();
const services = ref<Service[]>([]);
const loading = ref(true);
const showForm = ref(false);
const editingId = ref<string | null>(null);
const error = ref("");

const form = reactive({
  name: "",
  description: "",
  durationMinutes: 30,
  price: 0,
});

const palette = [
  "from-gold-400 to-gold-600",
  "from-rose-400 to-rose-600",
  "from-emerald-400 to-emerald-600",
  "from-sky-400 to-sky-600",
  "from-violet-400 to-violet-600",
];
const colorFor = (id: string) => palette[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % palette.length];

function resetForm() {
  form.name = "";
  form.description = "";
  form.durationMinutes = 30;
  form.price = 0;
  editingId.value = null;
  showForm.value = false;
}

async function fetchServices() {
  loading.value = true;
  const { data } = await api.get<Service[]>("/services");
  services.value = data;
  loading.value = false;
}

function startEdit(service: Service) {
  editingId.value = service.id;
  form.name = service.name;
  form.description = service.description ?? "";
  form.durationMinutes = service.durationMinutes;
  form.price = Number(service.price);
  showForm.value = true;
}

async function handleSubmit() {
  error.value = "";
  try {
    if (editingId.value) {
      await api.patch(`/services/${editingId.value}`, form);
    } else {
      await api.post("/services", form);
    }
    resetForm();
    await fetchServices();
  } catch {
    error.value = "Hizmet kaydedilemedi.";
  }
}

async function toggleActive(service: Service) {
  await api.patch(`/services/${service.id}`, { active: !service.active });
  await fetchServices();
}

async function remove(service: Service) {
  if (!confirm(`"${service.name}" hizmetini silmek istediğinize emin misiniz?`)) return;
  await api.delete(`/services/${service.id}`);
  await fetchServices();
}

onMounted(fetchServices);
</script>

<template>
  <div>
    <PageHeader title="Hizmetler" subtitle="Sunduğunuz hizmetleri, sürelerini ve fiyatlarını yönetin">
      <button
        v-if="auth.isOwner"
        class="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-gold-500 to-gold-600 text-white text-sm font-semibold px-4 py-2.5 shadow-glow hover:shadow-glow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all"
        @click="showForm = !showForm"
      >
        <Icon :name="showForm ? 'x' : 'plus'" :size="16" />
        {{ showForm ? "Vazgeç" : "Yeni hizmet" }}
      </button>
    </PageHeader>

    <Transition
      enter-active-class="transition ease-out duration-200"
      enter-from-class="opacity-0 -translate-y-2"
      enter-to-class="opacity-100 translate-y-0"
    >
      <form
        v-if="showForm"
        class="bg-white border border-gray-200 rounded-2xl p-6 mb-6 grid gap-4 sm:grid-cols-2 shadow-soft"
        @submit.prevent="handleSubmit"
      >
        <div class="sm:col-span-2">
          <label class="block text-sm font-medium text-gray-700 mb-1.5">Hizmet adı</label>
          <input
            v-model="form.name"
            required
            placeholder="Örn. Saç Kesimi"
            class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1.5">Süre (dakika)</label>
          <input
            v-model.number="form.durationMinutes"
            type="number"
            min="5"
            step="5"
            required
            class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1.5">Fiyat (₺)</label>
          <input
            v-model.number="form.price"
            type="number"
            min="0"
            step="0.01"
            required
            class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow"
          />
        </div>
        <div class="sm:col-span-2">
          <label class="block text-sm font-medium text-gray-700 mb-1.5">Açıklama (opsiyonel)</label>
          <textarea
            v-model="form.description"
            rows="2"
            class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow"
          />
        </div>
        <p v-if="error" class="text-sm text-rose-600 sm:col-span-2">{{ error }}</p>
        <div class="sm:col-span-2">
          <button
            type="submit"
            class="rounded-lg bg-gradient-to-r from-gold-500 to-gold-600 text-white text-sm font-semibold px-5 py-2.5 shadow-glow hover:shadow-glow-lg transition-shadow"
          >
            {{ editingId ? "Güncelle" : "Kaydet" }}
          </button>
        </div>
      </form>
    </Transition>

    <SkeletonList v-if="loading" :rows="3" />

    <EmptyState
      v-else-if="services.length === 0"
      icon="tag"
      title="Henüz hizmet eklenmedi"
      description="Müşterilerin randevu alabilmesi için önce bir hizmet ekleyin."
    >
      <template v-if="auth.isOwner" #action>
        <button
          class="text-sm font-semibold text-gold-700 hover:text-gold-800"
          @click="showForm = true"
        >
          + İlk hizmeti ekle
        </button>
      </template>
    </EmptyState>

    <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div
        v-for="service in services"
        :key="service.id"
        class="group relative bg-white border border-gray-200 rounded-2xl p-5 shadow-soft hover:border-gold-300 hover:shadow-glow hover:-translate-y-0.5 transition-all"
        :class="{ 'opacity-60': !service.active }"
      >
        <div class="flex items-start justify-between mb-4">
          <div
            class="w-11 h-11 rounded-xl bg-gradient-to-br text-white flex items-center justify-center shadow-sm"
            :class="colorFor(service.id)"
          >
            <Icon name="tag" :size="20" />
          </div>
          <span
            v-if="!service.active"
            class="text-[11px] font-semibold uppercase tracking-wide text-gray-400 bg-gray-100 px-2 py-1 rounded-full"
          >
            Pasif
          </span>
        </div>

        <h3 class="font-display text-base font-semibold text-gray-900">{{ service.name }}</h3>
        <p v-if="service.description" class="text-xs text-gray-500 mt-1 line-clamp-2">{{ service.description }}</p>

        <div class="flex items-center gap-2 mt-4">
          <span class="inline-flex items-center gap-1 text-xs font-medium text-gray-600 bg-gray-100 px-2.5 py-1 rounded-full">
            <Icon name="clock" :size="12" /> {{ service.durationMinutes }} dk
          </span>
          <span class="inline-flex items-center text-xs font-semibold text-gold-700 bg-gold-50 ring-1 ring-gold-200 px-2.5 py-1 rounded-full">
            {{ Number(service.price).toFixed(2) }} ₺
          </span>
        </div>

        <div v-if="auth.isOwner" class="flex items-center gap-1 mt-4 pt-4 border-t border-gray-100 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            class="flex-1 inline-flex items-center justify-center gap-1 text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-lg py-1.5 transition-colors"
            @click="toggleActive(service)"
          >
            {{ service.active ? "Pasifleştir" : "Aktifleştir" }}
          </button>
          <button
            class="flex-1 inline-flex items-center justify-center gap-1 text-xs font-medium text-gold-700 hover:text-gold-800 hover:bg-gold-50 rounded-lg py-1.5 transition-colors"
            @click="startEdit(service)"
          >
            <Icon name="edit" :size="13" /> Düzenle
          </button>
          <button
            class="flex-1 inline-flex items-center justify-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg py-1.5 transition-colors"
            @click="remove(service)"
          >
            <Icon name="trash" :size="13" /> Sil
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
