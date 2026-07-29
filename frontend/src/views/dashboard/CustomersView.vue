<script setup lang="ts">
import { ref, onMounted, reactive } from "vue";
import { api } from "@/lib/api";
import type { Customer } from "@/types";
import { useAuthStore } from "@/stores/auth";
import Icon from "@/components/ui/Icon.vue";
import PageHeader from "@/components/ui/PageHeader.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import SkeletonList from "@/components/ui/SkeletonList.vue";

const auth = useAuthStore();
const customers = ref<Customer[]>([]);
const loading = ref(true);
const showForm = ref(false);
const editingId = ref<string | null>(null);
const error = ref("");
const search = ref("");

const palette = ["from-gold-400 to-gold-600", "from-rose-400 to-rose-600", "from-emerald-400 to-emerald-600", "from-sky-400 to-sky-600", "from-violet-400 to-violet-600"];
const colorFor = (id: string) => palette[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % palette.length];
const initials = (name: string) => name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

const form = reactive({
  name: "",
  phone: "",
  email: "",
  notes: "",
});

function resetForm() {
  form.name = "";
  form.phone = "";
  form.email = "";
  form.notes = "";
  editingId.value = null;
  showForm.value = false;
}

async function fetchCustomers() {
  loading.value = true;
  const { data } = await api.get<Customer[]>("/customers", { params: { search: search.value || undefined } });
  customers.value = data;
  loading.value = false;
}

function startEdit(customer: Customer) {
  editingId.value = customer.id;
  form.name = customer.name;
  form.phone = customer.phone;
  form.email = customer.email ?? "";
  form.notes = customer.notes ?? "";
  showForm.value = true;
}

async function handleSubmit() {
  error.value = "";
  try {
    const payload = { ...form, email: form.email || undefined };
    if (editingId.value) {
      await api.patch(`/customers/${editingId.value}`, payload);
    } else {
      await api.post("/customers", payload);
    }
    resetForm();
    await fetchCustomers();
  } catch {
    error.value = "Müşteri kaydedilemedi.";
  }
}

async function remove(customer: Customer) {
  if (!confirm(`"${customer.name}" adlı müşteriyi silmek istediğinize emin misiniz?`)) return;
  await api.delete(`/customers/${customer.id}`);
  await fetchCustomers();
}

onMounted(fetchCustomers);
</script>

<template>
  <div>
    <PageHeader title="Müşteriler" subtitle="Müşteri bilgilerini görüntüleyin ve düzenleyin">
      <div class="relative">
        <Icon name="search" :size="15" class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          v-model="search"
          placeholder="İsim veya telefon ara..."
          class="rounded-lg border border-gray-300 bg-white pl-9 pr-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow"
          @keyup.enter="fetchCustomers"
        />
      </div>
      <button
        class="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-gold-500 to-gold-600 text-white text-sm font-semibold px-4 py-2.5 shadow-glow hover:shadow-glow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all"
        @click="showForm = !showForm"
      >
        <Icon :name="showForm ? 'x' : 'plus'" :size="16" />
        {{ showForm ? "Vazgeç" : "Yeni müşteri" }}
      </button>
    </PageHeader>

    <Transition
      enter-active-class="transition ease-out duration-200"
      enter-from-class="opacity-0 -translate-y-2"
      enter-to-class="opacity-100 translate-y-0"
    >
      <form v-if="showForm" class="bg-white border border-gray-200 rounded-2xl p-6 mb-6 grid gap-4 sm:grid-cols-2 shadow-soft" @submit.prevent="handleSubmit">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1.5">Ad soyad</label>
          <input v-model="form.name" required class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1.5">Telefon</label>
          <input v-model="form.phone" required class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1.5">E-posta (opsiyonel)</label>
          <input v-model="form.email" type="email" class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1.5">Not (opsiyonel)</label>
          <input v-model="form.notes" class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow" />
        </div>
        <p v-if="error" class="text-sm text-rose-600 sm:col-span-2">{{ error }}</p>
        <div class="sm:col-span-2">
          <button type="submit" class="rounded-lg bg-gradient-to-r from-gold-500 to-gold-600 text-white text-sm font-semibold px-5 py-2.5 shadow-glow hover:shadow-glow-lg transition-shadow">
            {{ editingId ? "Güncelle" : "Kaydet" }}
          </button>
        </div>
      </form>
    </Transition>

    <SkeletonList v-if="loading" :rows="4" />

    <EmptyState v-else-if="customers.length === 0" icon="users" title="Müşteri bulunamadı" description="Yeni bir müşteri ekleyin veya arama kriterlerinizi değiştirin." />

    <div v-else class="bg-white border border-gray-200 rounded-2xl divide-y divide-gray-100 shadow-soft overflow-hidden">
      <div v-for="customer in customers" :key="customer.id" class="group flex items-center justify-between px-5 py-4 hover:bg-gray-50/60 transition-colors">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-10 h-10 rounded-full bg-gradient-to-br text-white flex items-center justify-center text-xs font-bold shrink-0" :class="colorFor(customer.id)">
            {{ initials(customer.name) }}
          </div>
          <div class="min-w-0">
            <p class="text-sm font-medium text-gray-900 truncate">{{ customer.name }}</p>
            <p class="text-xs text-gray-500 truncate">{{ customer.phone }} <span v-if="customer.email">· {{ customer.email }}</span></p>
          </div>
        </div>
        <div class="flex items-center gap-1.5 flex-wrap justify-end">
          <span
            v-for="pkg in customer.packages"
            :key="pkg.id"
            class="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-gold-700 bg-gold-50 ring-1 ring-gold-200 px-2 py-1 rounded-full"
            :title="pkg.packageName"
          >
            <Icon name="award" :size="11" /> {{ pkg.remainingSessions }}/{{ pkg.totalSessions }}
          </span>
          <span
            v-if="customer.loyaltyPoints > 0"
            class="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 ring-1 ring-amber-200 px-2 py-1 rounded-full"
          >
            <Icon name="sparkles" :size="11" /> {{ customer.loyaltyPoints }} puan
          </span>
          <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button class="inline-flex items-center gap-1 text-xs font-medium text-gold-700 hover:text-gold-800 hover:bg-gold-50 rounded-lg px-2.5 py-1.5 transition-colors" @click="startEdit(customer)">
            <Icon name="edit" :size="13" /> Düzenle
          </button>
          <button v-if="auth.isOwner" class="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg px-2.5 py-1.5 transition-colors" @click="remove(customer)">
            <Icon name="trash" :size="13" /> Sil
          </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
