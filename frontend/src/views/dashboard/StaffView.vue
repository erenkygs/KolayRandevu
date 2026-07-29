<script setup lang="ts">
import { ref, onMounted, reactive } from "vue";
import { api } from "@/lib/api";
import type { Staff, Service } from "@/types";
import { useAuthStore } from "@/stores/auth";
import Icon from "@/components/ui/Icon.vue";
import PageHeader from "@/components/ui/PageHeader.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import SkeletonList from "@/components/ui/SkeletonList.vue";

const auth = useAuthStore();
const staffList = ref<Staff[]>([]);
const services = ref<Service[]>([]);
const loading = ref(true);
const showForm = ref(false);
const editingId = ref<string | null>(null);
const error = ref("");

const form = reactive({
  name: "",
  phone: "",
  serviceIds: [] as string[],
});

const palette = ["from-gold-400 to-gold-600", "from-rose-400 to-rose-600", "from-emerald-400 to-emerald-600", "from-sky-400 to-sky-600", "from-violet-400 to-violet-600"];
const colorFor = (id: string) => palette[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % palette.length];
const initials = (name: string) =>
  name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

function resetForm() {
  form.name = "";
  form.phone = "";
  form.serviceIds = [];
  editingId.value = null;
  showForm.value = false;
}

async function fetchAll() {
  loading.value = true;
  const [staffRes, servicesRes] = await Promise.all([
    api.get<Staff[]>("/staff"),
    api.get<Service[]>("/services"),
  ]);
  staffList.value = staffRes.data;
  services.value = servicesRes.data;
  loading.value = false;
}

function startEdit(staff: Staff) {
  editingId.value = staff.id;
  form.name = staff.name;
  form.phone = staff.phone ?? "";
  form.serviceIds = staff.services?.map((s) => s.id) ?? [];
  showForm.value = true;
}

async function handleSubmit() {
  error.value = "";
  try {
    if (editingId.value) {
      await api.patch(`/staff/${editingId.value}`, form);
    } else {
      await api.post("/staff", form);
    }
    resetForm();
    await fetchAll();
  } catch {
    error.value = "Personel kaydedilemedi.";
  }
}

async function toggleActive(staff: Staff) {
  await api.patch(`/staff/${staff.id}`, { active: !staff.active });
  await fetchAll();
}

async function remove(staff: Staff) {
  if (!confirm(`"${staff.name}" adlı personeli silmek istediğinize emin misiniz?`)) return;
  await api.delete(`/staff/${staff.id}`);
  await fetchAll();
}

onMounted(fetchAll);
</script>

<template>
  <div>
    <PageHeader title="Personel" subtitle="Ekibinizi ve verdikleri hizmetleri yönetin">
      <button
        v-if="auth.isOwner"
        class="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-gold-500 to-gold-600 text-white text-sm font-semibold px-4 py-2.5 shadow-glow hover:shadow-glow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all"
        @click="showForm = !showForm"
      >
        <Icon :name="showForm ? 'x' : 'plus'" :size="16" />
        {{ showForm ? "Vazgeç" : "Yeni personel" }}
      </button>
    </PageHeader>

    <Transition
      enter-active-class="transition ease-out duration-200"
      enter-from-class="opacity-0 -translate-y-2"
      enter-to-class="opacity-100 translate-y-0"
    >
      <form v-if="showForm" class="bg-white border border-gray-200 rounded-2xl p-6 mb-6 space-y-4 shadow-soft" @submit.prevent="handleSubmit">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1.5">Ad soyad</label>
          <input v-model="form.name" required class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1.5">Telefon (opsiyonel)</label>
          <input v-model="form.phone" class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow" />
        </div>
        <div v-if="services.length > 0">
          <label class="block text-sm font-medium text-gray-700 mb-2">Verebileceği hizmetler</label>
          <div class="flex flex-wrap gap-2">
            <label
              v-for="service in services"
              :key="service.id"
              class="flex items-center gap-2 text-sm rounded-full px-3.5 py-1.5 border cursor-pointer transition-colors"
              :class="form.serviceIds.includes(service.id) ? 'bg-gold-50 border-gold-300 text-gold-700' : 'bg-gray-50 border-gray-200 text-gray-700 hover:border-gray-300'"
            >
              <input type="checkbox" :value="service.id" v-model="form.serviceIds" class="hidden" />
              {{ service.name }}
            </label>
          </div>
        </div>
        <p v-if="error" class="text-sm text-rose-600">{{ error }}</p>
        <button type="submit" class="rounded-lg bg-gradient-to-r from-gold-500 to-gold-600 text-white text-sm font-semibold px-5 py-2.5 shadow-glow hover:shadow-glow-lg transition-shadow">
          {{ editingId ? "Güncelle" : "Kaydet" }}
        </button>
      </form>
    </Transition>

    <SkeletonList v-if="loading" :rows="3" />

    <EmptyState
      v-else-if="staffList.length === 0"
      icon="scissors"
      title="Henüz personel eklenmedi"
      description="Randevu alabilmek için en az bir personel eklemeniz gerekir."
    >
      <template v-if="auth.isOwner" #action>
        <button class="text-sm font-semibold text-gold-700 hover:text-gold-800" @click="showForm = true">+ İlk personeli ekle</button>
      </template>
    </EmptyState>

    <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div
        v-for="staff in staffList"
        :key="staff.id"
        class="group relative bg-white border border-gray-200 rounded-2xl p-5 shadow-soft hover:border-gold-300 hover:shadow-glow hover:-translate-y-0.5 transition-all"
        :class="{ 'opacity-60': !staff.active }"
      >
        <div class="flex items-start justify-between mb-4">
          <div class="w-11 h-11 rounded-full bg-gradient-to-br text-white flex items-center justify-center text-sm font-bold shadow-sm" :class="colorFor(staff.id)">
            {{ initials(staff.name) }}
          </div>
          <span v-if="!staff.active" class="text-[11px] font-semibold uppercase tracking-wide text-gray-400 bg-gray-100 px-2 py-1 rounded-full">
            Pasif
          </span>
        </div>

        <h3 class="font-display text-base font-semibold text-gray-900">{{ staff.name }}</h3>
        <p class="text-xs text-gray-500 mt-1 flex items-center gap-1">
          <Icon name="phone" :size="12" /> {{ staff.phone || "Telefon eklenmedi" }}
        </p>

        <div class="flex flex-wrap gap-1.5 mt-3">
          <span
            v-for="service in staff.services"
            :key="service.id"
            class="text-[11px] font-medium text-gray-600 bg-gray-100 px-2 py-1 rounded-full"
          >
            {{ service.name }}
          </span>
          <span v-if="!staff.services || staff.services.length === 0" class="text-xs text-gray-400">Hizmet atanmadı</span>
        </div>

        <div v-if="auth.isOwner" class="flex items-center gap-1 mt-4 pt-4 border-t border-gray-100 opacity-0 group-hover:opacity-100 transition-opacity">
          <button class="flex-1 inline-flex items-center justify-center gap-1 text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-lg py-1.5 transition-colors" @click="toggleActive(staff)">
            {{ staff.active ? "Pasifleştir" : "Aktifleştir" }}
          </button>
          <button class="flex-1 inline-flex items-center justify-center gap-1 text-xs font-medium text-gold-700 hover:text-gold-800 hover:bg-gold-50 rounded-lg py-1.5 transition-colors" @click="startEdit(staff)">
            <Icon name="edit" :size="13" /> Düzenle
          </button>
          <button class="flex-1 inline-flex items-center justify-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg py-1.5 transition-colors" @click="remove(staff)">
            <Icon name="trash" :size="13" /> Sil
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
