<script setup lang="ts">
import { ref, onMounted, reactive, computed } from "vue";
import { api } from "@/lib/api";
import type { Service, ServicePackage, CustomerPackage, Customer, CustomerPackageStatus } from "@/types";
import { useAuthStore } from "@/stores/auth";
import Icon from "@/components/ui/Icon.vue";
import PageHeader from "@/components/ui/PageHeader.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import SkeletonList from "@/components/ui/SkeletonList.vue";

const auth = useAuthStore();
const services = ref<Service[]>([]);
const packages = ref<ServicePackage[]>([]);
const sales = ref<CustomerPackage[]>([]);
const loading = ref(true);

const showForm = ref(false);
const editingId = ref<string | null>(null);
const error = ref("");

const form = reactive({
  serviceId: "",
  name: "",
  totalSessions: 10,
  price: 0,
  validityDays: 180 as number | null,
});

const showSellForm = ref(false);
const sellError = ref("");
const selling = ref(false);
const customerSearch = ref("");
const customerOptions = ref<Customer[]>([]);
const sellForm = reactive({
  customerId: "",
  packageId: "",
});

const statusLabels: Record<CustomerPackageStatus, string> = {
  ACTIVE: "Aktif",
  EXPIRED: "Süresi Doldu",
  COMPLETED: "Tükendi",
};

const statusStyles: Record<CustomerPackageStatus, string> = {
  ACTIVE: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  EXPIRED: "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
  COMPLETED: "bg-gray-100 text-gray-500 ring-1 ring-gray-200",
};

const activePackages = computed(() => packages.value.filter((p) => p.active));

function resetForm() {
  form.serviceId = "";
  form.name = "";
  form.totalSessions = 10;
  form.price = 0;
  form.validityDays = 180;
  editingId.value = null;
  showForm.value = false;
}

async function fetchAll() {
  loading.value = true;
  const [servicesRes, packagesRes, salesRes] = await Promise.all([
    api.get<Service[]>("/services"),
    api.get<ServicePackage[]>("/packages"),
    api.get<CustomerPackage[]>("/customer-packages"),
  ]);
  services.value = servicesRes.data;
  packages.value = packagesRes.data;
  sales.value = salesRes.data;
  loading.value = false;
}

function startEdit(pkg: ServicePackage) {
  editingId.value = pkg.id;
  form.serviceId = pkg.serviceId;
  form.name = pkg.name;
  form.totalSessions = pkg.totalSessions;
  form.price = Number(pkg.price);
  form.validityDays = pkg.validityDays;
  showForm.value = true;
}

async function handleSubmit() {
  error.value = "";
  try {
    const payload = { ...form, validityDays: form.validityDays || undefined };
    if (editingId.value) {
      await api.patch(`/packages/${editingId.value}`, payload);
    } else {
      await api.post("/packages", payload);
    }
    resetForm();
    await fetchAll();
  } catch {
    error.value = "Paket kaydedilemedi.";
  }
}

async function toggleActive(pkg: ServicePackage) {
  await api.patch(`/packages/${pkg.id}`, { active: !pkg.active });
  await fetchAll();
}

async function remove(pkg: ServicePackage) {
  if (!confirm(`"${pkg.name}" paketini silmek istediğinize emin misiniz?`)) return;
  await api.delete(`/packages/${pkg.id}`);
  await fetchAll();
}

async function searchCustomers() {
  const { data } = await api.get<Customer[]>("/customers", { params: { search: customerSearch.value || undefined } });
  customerOptions.value = data;
}

async function handleSell() {
  sellError.value = "";
  selling.value = true;
  try {
    await api.post("/customer-packages", sellForm);
    sellForm.customerId = "";
    sellForm.packageId = "";
    customerSearch.value = "";
    showSellForm.value = false;
    await fetchAll();
  } catch (err: any) {
    sellError.value = err?.response?.data?.message ?? "Paket satılamadı.";
  } finally {
    selling.value = false;
  }
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("tr-TR");
}

onMounted(fetchAll);
</script>

<template>
  <div>
    <PageHeader title="Paketler" subtitle="Seans paketleri tanımlayın, müşterilere satın ve kullanımlarını takip edin">
      <button
        v-if="auth.isOwner"
        class="inline-flex items-center gap-1.5 rounded-lg border border-gold-300 bg-gold-50 text-gold-800 text-sm font-semibold px-4 py-2.5 hover:bg-gold-100 transition-colors"
        @click="showSellForm = !showSellForm"
      >
        <Icon :name="showSellForm ? 'x' : 'plus'" :size="16" />
        {{ showSellForm ? "Vazgeç" : "Müşteriye paket sat" }}
      </button>
      <button
        v-if="auth.isOwner"
        class="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-gold-500 to-gold-600 text-white text-sm font-semibold px-4 py-2.5 shadow-glow hover:shadow-glow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all"
        @click="showForm = !showForm"
      >
        <Icon :name="showForm ? 'x' : 'plus'" :size="16" />
        {{ showForm ? "Vazgeç" : "Yeni paket tanımı" }}
      </button>
    </PageHeader>

    <Transition
      enter-active-class="transition ease-out duration-200"
      enter-from-class="opacity-0 -translate-y-2"
      enter-to-class="opacity-100 translate-y-0"
    >
      <form v-if="showSellForm" class="bg-white border border-gray-200 rounded-2xl p-6 mb-6 space-y-4 shadow-soft" @submit.prevent="handleSell">
        <h2 class="text-sm font-semibold text-gray-900 flex items-center gap-2">
          <Icon name="award" :size="16" class="text-gold-600" /> Müşteriye paket sat
        </h2>
        <div class="flex items-center gap-2">
          <div class="relative flex-1">
            <Icon name="search" :size="15" class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              v-model="customerSearch"
              placeholder="İsim veya telefon ara..."
              class="w-full rounded-lg border border-gray-300 pl-9 pr-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60"
              @keyup.enter="searchCustomers"
            />
          </div>
          <button type="button" class="text-sm font-medium text-gold-700 hover:text-gold-800 px-2" @click="searchCustomers">Ara</button>
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <select v-model="sellForm.customerId" required class="rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60">
            <option value="" disabled>Müşteri seçin</option>
            <option v-for="customer in customerOptions" :key="customer.id" :value="customer.id">
              {{ customer.name }} ({{ customer.phone }})
            </option>
          </select>
          <select v-model="sellForm.packageId" required class="rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60">
            <option value="" disabled>Paket seçin</option>
            <option v-for="pkg in activePackages" :key="pkg.id" :value="pkg.id">
              {{ pkg.name }} — {{ Number(pkg.price).toFixed(2) }} ₺
            </option>
          </select>
        </div>
        <p v-if="sellError" class="text-sm text-rose-600">{{ sellError }}</p>
        <button
          type="submit"
          :disabled="selling"
          class="rounded-lg bg-gradient-to-r from-gold-500 to-gold-600 text-white text-sm font-semibold px-5 py-2.5 shadow-glow hover:shadow-glow-lg transition-shadow disabled:opacity-60"
        >
          {{ selling ? "Kaydediliyor..." : "Paketi sat" }}
        </button>
      </form>
    </Transition>

    <Transition
      enter-active-class="transition ease-out duration-200"
      enter-from-class="opacity-0 -translate-y-2"
      enter-to-class="opacity-100 translate-y-0"
    >
      <form v-if="showForm" class="bg-white border border-gray-200 rounded-2xl p-6 mb-6 grid gap-4 sm:grid-cols-2 shadow-soft" @submit.prevent="handleSubmit">
        <div class="sm:col-span-2">
          <label class="block text-sm font-medium text-gray-700 mb-1.5">Paket adı</label>
          <input v-model="form.name" required placeholder="Örn. 10 Seans Saç Kesimi Paketi" class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1.5">Hizmet</label>
          <select v-model="form.serviceId" required class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow">
            <option value="" disabled>Seçin</option>
            <option v-for="service in services" :key="service.id" :value="service.id">{{ service.name }}</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1.5">Seans sayısı</label>
          <input v-model.number="form.totalSessions" type="number" min="2" required class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1.5">Paket fiyatı (₺)</label>
          <input v-model.number="form.price" type="number" min="0" step="0.01" required class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1.5">Geçerlilik (gün, opsiyonel)</label>
          <input v-model.number="form.validityDays" type="number" min="1" placeholder="Süresiz için boş bırakın" class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow" />
        </div>
        <p v-if="error" class="text-sm text-rose-600 sm:col-span-2">{{ error }}</p>
        <div class="sm:col-span-2">
          <button type="submit" class="rounded-lg bg-gradient-to-r from-gold-500 to-gold-600 text-white text-sm font-semibold px-5 py-2.5 shadow-glow hover:shadow-glow-lg transition-shadow">
            {{ editingId ? "Güncelle" : "Kaydet" }}
          </button>
        </div>
      </form>
    </Transition>

    <SkeletonList v-if="loading" :rows="3" />

    <template v-else>
      <EmptyState
        v-if="packages.length === 0"
        icon="award"
        title="Henüz paket tanımlanmadı"
        description="Müşterilere seans paketi satabilmek için önce bir paket tanımlayın."
      >
        <template v-if="auth.isOwner" #action>
          <button class="text-sm font-semibold text-gold-700 hover:text-gold-800" @click="showForm = true">+ İlk paketi tanımla</button>
        </template>
      </EmptyState>

      <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-8">
        <div
          v-for="pkg in packages"
          :key="pkg.id"
          class="group relative bg-white border border-gray-200 rounded-2xl p-5 shadow-soft hover:border-gold-300 hover:shadow-glow hover:-translate-y-0.5 transition-all"
          :class="{ 'opacity-60': !pkg.active }"
        >
          <div class="flex items-start justify-between mb-4">
            <div class="w-11 h-11 rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 text-white flex items-center justify-center shadow-sm">
              <Icon name="award" :size="20" />
            </div>
            <span v-if="!pkg.active" class="text-[11px] font-semibold uppercase tracking-wide text-gray-400 bg-gray-100 px-2 py-1 rounded-full">Pasif</span>
          </div>
          <h3 class="font-display text-base font-semibold text-gray-900">{{ pkg.name }}</h3>
          <p class="text-xs text-gray-500 mt-1">{{ pkg.service?.name }}</p>
          <div class="flex items-center gap-2 mt-4 flex-wrap">
            <span class="inline-flex items-center gap-1 text-xs font-medium text-gray-600 bg-gray-100 px-2.5 py-1 rounded-full">
              {{ pkg.totalSessions }} seans
            </span>
            <span class="inline-flex items-center text-xs font-semibold text-gold-700 bg-gold-50 ring-1 ring-gold-200 px-2.5 py-1 rounded-full">
              {{ Number(pkg.price).toFixed(2) }} ₺
            </span>
            <span v-if="pkg.validityDays" class="inline-flex items-center gap-1 text-xs font-medium text-gray-500">
              <Icon name="clock" :size="12" /> {{ pkg.validityDays }} gün geçerli
            </span>
          </div>
          <div v-if="auth.isOwner" class="flex items-center gap-1 mt-4 pt-4 border-t border-gray-100 opacity-0 group-hover:opacity-100 transition-opacity">
            <button class="flex-1 inline-flex items-center justify-center gap-1 text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-lg py-1.5 transition-colors" @click="toggleActive(pkg)">
              {{ pkg.active ? "Pasifleştir" : "Aktifleştir" }}
            </button>
            <button class="flex-1 inline-flex items-center justify-center gap-1 text-xs font-medium text-gold-700 hover:text-gold-800 hover:bg-gold-50 rounded-lg py-1.5 transition-colors" @click="startEdit(pkg)">
              <Icon name="edit" :size="13" /> Düzenle
            </button>
            <button class="flex-1 inline-flex items-center justify-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg py-1.5 transition-colors" @click="remove(pkg)">
              <Icon name="trash" :size="13" /> Sil
            </button>
          </div>
        </div>
      </div>

      <h2 class="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
        <Icon name="users" :size="15" class="text-gold-600" /> Satılan paketler
      </h2>
      <EmptyState v-if="sales.length === 0" icon="inbox" title="Henüz paket satılmadı" description="Yukarıdan bir müşteriye paket satarak başlayın." />
      <div v-else class="bg-white border border-gray-200 rounded-2xl divide-y divide-gray-100 shadow-soft overflow-hidden">
        <div v-for="sale in sales" :key="sale.id" class="flex items-center justify-between px-5 py-4 flex-wrap gap-3">
          <div class="min-w-0">
            <p class="text-sm font-medium text-gray-900 truncate">{{ sale.customer?.name }} — {{ sale.packageName }}</p>
            <p class="text-xs text-gray-500 mt-0.5">
              {{ formatDate(sale.purchasedAt) }} tarihinde satıldı
              <span v-if="sale.expiresAt"> · {{ formatDate(sale.expiresAt) }} tarihine kadar geçerli</span>
            </p>
          </div>
          <div class="flex items-center gap-2 flex-wrap">
            <span class="text-xs font-semibold text-gray-700 bg-gray-100 px-2.5 py-1 rounded-full">
              {{ sale.remainingSessions }}/{{ sale.totalSessions }} seans kaldı
            </span>
            <span class="inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-full" :class="statusStyles[sale.status]">
              {{ statusLabels[sale.status] }}
            </span>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
