<script setup lang="ts">
import { ref, onMounted, reactive, computed, watch } from "vue";
import { api } from "@/lib/api";
import { toLocalDateString, parseLocalDate, todayLocalDateString } from "@/lib/date";
import type { Appointment, Staff, Service, Customer, AppointmentStatus, WorkingHours } from "@/types";
import { useAuthStore } from "@/stores/auth";
import Icon from "@/components/ui/Icon.vue";
import PageHeader from "@/components/ui/PageHeader.vue";
import EmptyState from "@/components/ui/EmptyState.vue";
import SkeletonList from "@/components/ui/SkeletonList.vue";
import StatCard from "@/components/ui/StatCard.vue";
import SelectMenu from "@/components/ui/SelectMenu.vue";
import CalendarGrid from "@/components/appointments/CalendarGrid.vue";

const auth = useAuthStore();
const appointments = ref<Appointment[]>([]);
const staffList = ref<Staff[]>([]);
const services = ref<Service[]>([]);
const workingHours = ref<WorkingHours[]>([]);
const loading = ref(true);
const showForm = ref(false);
const error = ref("");
const viewMode = ref<"list" | "calendar">("calendar");
const selectedAppointment = ref<Appointment | null>(null);

const selectedDate = ref(todayLocalDateString());
const staffFilter = ref("");

const useExistingCustomer = ref(true);
const customerSearch = ref("");
const customerOptions = ref<Customer[]>([]);
const selectedCustomerPackageId = ref("");

const form = reactive({
  staffId: "",
  serviceId: "",
  time: "",
  customerId: "",
  customerName: "",
  customerPhone: "",
  notes: "",
});

const customerPackageOptions = computed(() => {
  const customer = customerOptions.value.find((c) => c.id === form.customerId);
  return (customer?.packages ?? []).filter(
    (p) => p.serviceId === form.serviceId && p.status === "ACTIVE" && p.remainingSessions > 0,
  );
});

watch([() => form.customerId, () => form.serviceId], () => {
  selectedCustomerPackageId.value = "";
});

const statusLabels: Record<AppointmentStatus, string> = {
  PENDING: "Bekliyor",
  CONFIRMED: "Onaylandı",
  CANCELLED: "İptal",
  COMPLETED: "Tamamlandı",
  NO_SHOW: "Gelmedi",
};

const statusStyles: Record<AppointmentStatus, string> = {
  PENDING: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  CONFIRMED: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  CANCELLED: "bg-gray-100 text-gray-500 ring-1 ring-gray-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  NO_SHOW: "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
};

const statusDot: Record<AppointmentStatus, string> = {
  PENDING: "bg-amber-500",
  CONFIRMED: "bg-sky-500",
  CANCELLED: "bg-gray-400",
  COMPLETED: "bg-emerald-500",
  NO_SHOW: "bg-rose-500",
};

const dayLabels = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
const monthLabels = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];

const weekDates = computed(() => {
  const current = parseLocalDate(selectedDate.value);
  const dow = current.getDay() === 0 ? 7 : current.getDay(); // 1 = Mon ... 7 = Sun
  const monday = new Date(current);
  monday.setDate(current.getDate() - (dow - 1));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
});

const headerLabel = computed(() => {
  const d = parseLocalDate(selectedDate.value);
  return `${d.getDate()} ${monthLabels[d.getMonth()]} ${d.getFullYear()}`;
});

const sortedAppointments = computed(() =>
  [...appointments.value].sort((a, b) => a.startTime.localeCompare(b.startTime)),
);

const calendarStaffColumns = computed(() => {
  const active = staffList.value.filter((s) => s.active);
  return staffFilter.value ? active.filter((s) => s.id === staffFilter.value) : active;
});

const staffFilterOptions = computed(() => [
  { label: "Tüm personel", value: "" },
  ...staffList.value.map((s) => ({ label: s.name, value: s.id })),
]);

watch(staffFilter, fetchAppointments);

const dayHourRange = computed(() => {
  const dow = parseLocalDate(selectedDate.value).getDay();
  const matches = workingHours.value.filter((h) => h.staffId === null && h.dayOfWeek === dow);
  if (matches.length === 0) return { start: 8, end: 20 };
  const start = Math.min(...matches.map((h) => Number(h.startTime.split(":")[0])));
  const endRaw = Math.max(...matches.map((h) => Number(h.endTime.split(":")[0]) + (h.endTime.split(":")[1] !== "00" ? 1 : 0)));
  const end = Math.max(endRaw, start + 1);
  return { start, end };
});

const stats = computed(() => {
  const list = appointments.value;
  const confirmed = list.filter((a) => a.status === "CONFIRMED").length;
  const pending = list.filter((a) => a.status === "PENDING").length;
  const revenue = list
    .filter((a) => a.status === "CONFIRMED" || a.status === "COMPLETED")
    .reduce((sum, a) => sum + Number(a.service?.price ?? 0), 0);
  return { total: list.length, confirmed, pending, revenue };
});

function resetForm() {
  form.staffId = "";
  form.serviceId = "";
  form.time = "";
  form.customerId = "";
  form.customerName = "";
  form.customerPhone = "";
  form.notes = "";
  useExistingCustomer.value = true;
  customerSearch.value = "";
  selectedCustomerPackageId.value = "";
  showForm.value = false;
}

async function fetchAppointments() {
  loading.value = true;
  const dayStart = parseLocalDate(selectedDate.value);
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000 - 1);
  const { data } = await api.get<Appointment[]>("/appointments", {
    params: { from: dayStart.toISOString(), to: dayEnd.toISOString(), staffId: staffFilter.value || undefined },
  });
  appointments.value = data;
  loading.value = false;
}

function selectDate(d: Date) {
  selectedDate.value = toLocalDateString(d);
  fetchAppointments();
}

function shiftWeek(days: number) {
  const d = parseLocalDate(selectedDate.value);
  d.setDate(d.getDate() + days);
  selectDate(d);
}

function goToday() {
  selectDate(new Date());
}

async function fetchStaffAndServices() {
  const [staffRes, servicesRes, hoursRes] = await Promise.all([
    api.get<Staff[]>("/staff"),
    api.get<Service[]>("/services"),
    api.get<WorkingHours[]>("/business/working-hours"),
  ]);
  staffList.value = staffRes.data;
  services.value = servicesRes.data;
  workingHours.value = hoursRes.data;
}

function handleCreateSlot(payload: { staffId: string; time: string }) {
  selectedAppointment.value = null;
  showForm.value = true;
  form.staffId = payload.staffId;
  form.time = payload.time;
}

function handleSelectAppointment(appointment: Appointment) {
  showForm.value = false;
  selectedAppointment.value = appointment;
}

async function updateSelectedStatus(status: AppointmentStatus) {
  if (!selectedAppointment.value) return;
  await updateStatus(selectedAppointment.value, status);
  selectedAppointment.value = appointments.value.find((a) => a.id === selectedAppointment.value?.id) ?? null;
}

async function removeSelected() {
  if (!selectedAppointment.value) return;
  await remove(selectedAppointment.value);
  selectedAppointment.value = null;
}

async function searchCustomers() {
  const { data } = await api.get<Customer[]>("/customers", { params: { search: customerSearch.value || undefined } });
  customerOptions.value = data;
}

async function handleSubmit() {
  error.value = "";
  if (!form.time) {
    error.value = "Lütfen bir saat seçin.";
    return;
  }
  try {
    const payload: Record<string, unknown> = {
      staffId: form.staffId,
      serviceId: form.serviceId,
      startTime: new Date(form.time).toISOString(),
      notes: form.notes || undefined,
    };
    if (useExistingCustomer.value) {
      payload.customerId = form.customerId;
      if (selectedCustomerPackageId.value) {
        payload.customerPackageId = selectedCustomerPackageId.value;
      }
    } else {
      payload.customer = { name: form.customerName, phone: form.customerPhone };
    }
    await api.post("/appointments", payload);
    resetForm();
    await fetchAppointments();
  } catch (err: any) {
    error.value = err?.response?.data?.message ?? "Randevu oluşturulamadı.";
  }
}

async function updateStatus(appointment: Appointment, status: AppointmentStatus) {
  await api.patch(`/appointments/${appointment.id}`, { status });
  await fetchAppointments();
}

async function remove(appointment: Appointment) {
  if (!confirm("Bu randevuyu silmek istediğinize emin misiniz?")) return;
  await api.delete(`/appointments/${appointment.id}`);
  await fetchAppointments();
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
}

onMounted(async () => {
  await Promise.all([fetchStaffAndServices(), fetchAppointments()]);
});
</script>

<template>
  <div>
    <PageHeader title="Randevular" :subtitle="`${headerLabel} için günlük akış`">
      <div class="inline-flex rounded-lg border border-gray-200 bg-white p-1">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors"
          :class="viewMode === 'calendar' ? 'bg-gold-50 text-gold-800' : 'text-gray-500 hover:text-gray-800'"
          @click="viewMode = 'calendar'"
        >
          <Icon name="calendar" :size="14" /> Takvim
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors"
          :class="viewMode === 'list' ? 'bg-gold-50 text-gold-800' : 'text-gray-500 hover:text-gray-800'"
          @click="viewMode = 'list'"
        >
          <Icon name="inbox" :size="14" /> Liste
        </button>
      </div>
      <SelectMenu v-model="staffFilter" :options="staffFilterOptions" />
      <button
        class="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-gold-500 to-gold-600 text-white text-sm font-semibold px-4 py-2.5 shadow-glow hover:shadow-glow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all"
        @click="showForm = !showForm"
      >
        <Icon :name="showForm ? 'x' : 'plus'" :size="16" />
        {{ showForm ? "Vazgeç" : "Yeni randevu" }}
      </button>
    </PageHeader>

    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
      <StatCard icon="calendar" label="Toplam randevu" :value="stats.total" accent="gold" />
      <StatCard icon="check-circle" label="Onaylanan" :value="stats.confirmed" accent="sky" />
      <StatCard icon="clock" label="Bekleyen" :value="stats.pending" accent="emerald" />
      <StatCard icon="trending-up" label="Tahmini ciro" :value="`${stats.revenue.toFixed(0)} ₺`" accent="rose" />
    </div>

    <div class="bg-white border border-gray-200 rounded-2xl p-4 mb-6 shadow-soft">
      <div class="flex items-center justify-between mb-3">
        <button type="button" class="p-1.5 rounded-lg text-gray-400 hover:text-gold-700 hover:bg-gray-50 transition-colors" @click="shiftWeek(-7)">
          <Icon name="chevron-down" :size="16" class="rotate-90" />
        </button>
        <div class="flex items-center gap-2">
          <p class="font-display text-sm font-semibold text-gray-900">{{ headerLabel }}</p>
          <button type="button" class="text-xs font-semibold text-gold-700 hover:text-gold-800 bg-gold-50 rounded-full px-2.5 py-1" @click="goToday">
            Bugün
          </button>
        </div>
        <button type="button" class="p-1.5 rounded-lg text-gray-400 hover:text-gold-700 hover:bg-gray-50 transition-colors" @click="shiftWeek(7)">
          <Icon name="chevron-down" :size="16" class="-rotate-90" />
        </button>
      </div>
      <div class="grid grid-cols-7 gap-2">
        <button
          v-for="d in weekDates"
          :key="d.toISOString()"
          type="button"
          class="flex flex-col items-center gap-1 rounded-xl py-2.5 text-xs font-medium transition-all"
          :class="
            toLocalDateString(d) === selectedDate
              ? 'bg-gradient-to-b from-gold-500 to-gold-600 text-white shadow-glow'
              : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
          "
          @click="selectDate(d)"
        >
          <span>{{ dayLabels[d.getDay() === 0 ? 6 : d.getDay() - 1] }}</span>
          <span class="text-sm font-display font-semibold">{{ d.getDate() }}</span>
          <span
            v-if="toLocalDateString(d) === todayLocalDateString()"
            class="w-1 h-1 rounded-full"
            :class="toLocalDateString(d) === selectedDate ? 'bg-white' : 'bg-gold-500'"
          />
        </button>
      </div>
    </div>

    <Transition
      enter-active-class="transition ease-out duration-200"
      enter-from-class="opacity-0 -translate-y-2"
      enter-to-class="opacity-100 translate-y-0"
    >
      <form v-if="showForm" class="bg-white border border-gray-200 rounded-2xl p-6 mb-6 space-y-5 shadow-soft" @submit.prevent="handleSubmit">
        <div class="flex items-center justify-between -mt-1 -mb-1">
          <h2 class="text-sm font-semibold text-gray-900 flex items-center gap-2">
            <Icon name="plus" :size="15" class="text-gold-600" /> Yeni randevu
          </h2>
          <button
            type="button"
            class="text-gray-400 hover:text-gray-600 p-1.5 rounded-md hover:bg-gray-100 transition-colors"
            title="Kapat"
            @click="resetForm"
          >
            <Icon name="x" :size="18" />
          </button>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1.5">Personel</label>
            <select v-model="form.staffId" required class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow">
              <option value="" disabled>Seçin</option>
              <option v-for="staff in staffList" :key="staff.id" :value="staff.id">{{ staff.name }}</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1.5">Hizmet</label>
            <select v-model="form.serviceId" required class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow">
              <option value="" disabled>Seçin</option>
              <option v-for="service in services" :key="service.id" :value="service.id">
                {{ service.name }} ({{ service.durationMinutes }} dk)
              </option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1.5">Tarih / Saat</label>
            <input v-model="form.time" type="datetime-local" required class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1.5">Not (opsiyonel)</label>
            <input v-model="form.notes" class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow" />
          </div>
        </div>

        <div>
          <div class="flex items-center gap-4 mb-3">
            <label class="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input type="radio" :value="true" v-model="useExistingCustomer" class="accent-gold-600" /> Kayıtlı müşteri
            </label>
            <label class="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input type="radio" :value="false" v-model="useExistingCustomer" class="accent-gold-600" /> Yeni müşteri
            </label>
          </div>

          <template v-if="useExistingCustomer">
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
              <select v-model="form.customerId" required class="rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60">
                <option value="" disabled>Müşteri seçin</option>
                <option v-for="customer in customerOptions" :key="customer.id" :value="customer.id">
                  {{ customer.name }} ({{ customer.phone }})
                </option>
              </select>
            </div>

            <div v-if="customerPackageOptions.length > 0" class="mt-3">
              <label class="block text-sm font-medium text-gray-700 mb-1.5 flex items-center gap-1">
                <Icon name="award" :size="14" class="text-gold-600" /> Paket kullan (opsiyonel)
              </label>
              <select v-model="selectedCustomerPackageId" class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60">
                <option value="">Kullanma (tam ücret)</option>
                <option v-for="pkg in customerPackageOptions" :key="pkg.id" :value="pkg.id">
                  {{ pkg.packageName }} — {{ pkg.remainingSessions }}/{{ pkg.totalSessions }} seans kaldı
                </option>
              </select>
            </div>
          </template>
          <div v-else class="grid gap-4 sm:grid-cols-2">
            <input v-model="form.customerName" required placeholder="Ad soyad" class="rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60" />
            <input v-model="form.customerPhone" required placeholder="Telefon" class="rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60" />
          </div>
        </div>

        <p v-if="error" class="text-sm text-rose-600">{{ error }}</p>
        <button type="submit" class="rounded-lg bg-gradient-to-r from-gold-500 to-gold-600 text-white text-sm font-semibold px-5 py-2.5 shadow-glow hover:shadow-glow-lg transition-shadow">
          Randevuyu kaydet
        </button>
      </form>
    </Transition>

    <SkeletonList v-if="loading" :rows="4" />

    <CalendarGrid
      v-else-if="viewMode === 'calendar'"
      :date="selectedDate"
      :staff-columns="calendarStaffColumns"
      :appointments="sortedAppointments"
      :start-hour="dayHourRange.start"
      :end-hour="dayHourRange.end"
      @create-slot="handleCreateSlot"
      @select-appointment="handleSelectAppointment"
    />

    <EmptyState v-else-if="sortedAppointments.length === 0" icon="calendar" title="Bu tarihte randevu yok" description="Seçtiğiniz gün için henüz bir randevu bulunmuyor.">
      <template #action>
        <button class="text-sm font-semibold text-gold-700 hover:text-gold-800" @click="showForm = true">+ Randevu oluştur</button>
      </template>
    </EmptyState>

    <div v-else class="bg-white border border-gray-200 rounded-2xl divide-y divide-gray-100 shadow-soft overflow-hidden">
      <div v-for="appointment in sortedAppointments" :key="appointment.id" class="flex items-center justify-between px-5 py-4 flex-wrap gap-3 hover:bg-gray-50/60 transition-colors">
        <div class="flex items-center gap-3 min-w-0">
          <div class="flex flex-col items-center justify-center w-14 h-14 rounded-xl bg-gold-50 text-gold-700 ring-1 ring-gold-200 shrink-0">
            <span class="text-sm font-bold leading-none">{{ formatTime(appointment.startTime) }}</span>
          </div>
          <div class="min-w-0">
            <p class="text-sm font-medium text-gray-900 truncate flex items-center gap-1.5">
              {{ appointment.service?.name }} · {{ appointment.staff?.name }}
              <span
                v-if="appointment.customerPackageId"
                class="inline-flex items-center gap-1 text-[10px] font-semibold text-gold-700 bg-gold-50 ring-1 ring-gold-200 px-1.5 py-0.5 rounded-full"
              >
                <Icon name="award" :size="10" /> Paket
              </span>
            </p>
            <p class="text-xs text-gray-500 truncate">{{ appointment.customer?.name }} — {{ appointment.customer?.phone }}</p>
          </div>
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          <span class="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full" :class="statusStyles[appointment.status]">
            <span class="w-1.5 h-1.5 rounded-full" :class="statusDot[appointment.status]" />
            {{ statusLabels[appointment.status] }}
          </span>
          <select
            :value="appointment.status"
            class="text-sm rounded-lg border border-gray-300 bg-white text-gray-900 px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-gold-400/60"
            @change="updateStatus(appointment, ($event.target as HTMLSelectElement).value as AppointmentStatus)"
          >
            <option v-for="(label, value) in statusLabels" :key="value" :value="value">{{ label }}</option>
          </select>
          <button v-if="auth.isOwner" class="text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg p-1.5 transition-colors" title="Sil" @click="remove(appointment)">
            <Icon name="trash" :size="15" />
          </button>
        </div>
      </div>
    </div>

    <Transition
      enter-active-class="transition-opacity duration-150"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-100"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="selectedAppointment"
        class="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/30 backdrop-blur-sm px-4"
        @click.self="selectedAppointment = null"
      >
        <div class="w-full max-w-sm bg-white rounded-2xl shadow-card border border-gray-200 p-6 animate-fade-in">
          <div class="flex items-start justify-between mb-4">
            <div>
              <p class="font-display text-lg font-semibold text-gray-900">{{ selectedAppointment.service?.name }}</p>
              <p class="text-sm text-gray-500">{{ selectedAppointment.staff?.name }} · {{ formatTime(selectedAppointment.startTime) }}</p>
            </div>
            <button type="button" class="text-gray-400 hover:text-gray-600 p-1 rounded-md hover:bg-gray-100" @click="selectedAppointment = null">
              <Icon name="x" :size="18" />
            </button>
          </div>

          <div class="rounded-lg bg-gray-50 border border-gray-100 px-3.5 py-3 mb-4">
            <p class="text-sm font-medium text-gray-900">{{ selectedAppointment.customer?.name }}</p>
            <p class="text-xs text-gray-500">{{ selectedAppointment.customer?.phone }}</p>
            <p v-if="selectedAppointment.notes" class="text-xs text-gray-500 mt-1.5">{{ selectedAppointment.notes }}</p>
            <span
              v-if="selectedAppointment.customerPackageId"
              class="inline-flex items-center gap-1 mt-2 text-[11px] font-semibold text-gold-700 bg-gold-50 ring-1 ring-gold-200 px-2 py-0.5 rounded-full"
            >
              <Icon name="award" :size="11" /> Paket ile
            </span>
          </div>

          <label class="block text-sm font-medium text-gray-700 mb-1.5">Durum</label>
          <select
            :value="selectedAppointment.status"
            class="w-full rounded-lg border border-gray-300 bg-white text-gray-900 px-3.5 py-2.5 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-gold-400/60"
            @change="updateSelectedStatus(($event.target as HTMLSelectElement).value as AppointmentStatus)"
          >
            <option v-for="(label, value) in statusLabels" :key="value" :value="value">{{ label }}</option>
          </select>

          <button
            v-if="auth.isOwner"
            type="button"
            class="w-full inline-flex items-center justify-center gap-1.5 text-sm font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg py-2 transition-colors"
            @click="removeSelected"
          >
            <Icon name="trash" :size="14" /> Randevuyu sil
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>
