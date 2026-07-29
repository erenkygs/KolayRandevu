<script setup lang="ts">
import { ref, onMounted, computed, watch } from "vue";
import { useRoute } from "vue-router";
import { api } from "@/lib/api";
import type { Business, Service, Staff } from "@/types";
import { todayLocalDateString } from "@/lib/date";
import Icon from "@/components/ui/Icon.vue";

const route = useRoute();
const slug = route.params.slug as string;

const business = ref<(Business & { services: Service[]; staff: Staff[] }) | null>(null);
const loading = ref(true);
const notFound = ref(false);

const selectedServiceId = ref("");
const selectedStaffId = ref("");
const selectedDate = ref(todayLocalDateString());
const slots = ref<string[]>([]);
const slotsLoading = ref(false);
const selectedSlot = ref("");

const customerName = ref("");
const customerPhone = ref("");
const customerEmail = ref("");
const notes = ref("");

const submitting = ref(false);
const submitError = ref("");
const success = ref(false);

const selectedService = computed(() => business.value?.services.find((s) => s.id === selectedServiceId.value));

const availableStaff = computed(() => {
  if (!business.value) return [];
  if (!selectedService.value) return business.value.staff;
  const capable = selectedService.value.staff ?? [];
  return capable.length > 0 ? capable : business.value.staff;
});

async function fetchBusiness() {
  loading.value = true;
  try {
    const { data } = await api.get(`/public/business/${slug}`);
    business.value = data;
  } catch {
    notFound.value = true;
  } finally {
    loading.value = false;
  }
}

async function fetchSlots() {
  if (!selectedServiceId.value || !selectedStaffId.value || !selectedDate.value) {
    slots.value = [];
    return;
  }
  slotsLoading.value = true;
  selectedSlot.value = "";
  try {
    const { data } = await api.get(`/public/business/${slug}/availability`, {
      params: { serviceId: selectedServiceId.value, staffId: selectedStaffId.value, date: selectedDate.value },
    });
    slots.value = data.slots;
  } finally {
    slotsLoading.value = false;
  }
}

watch([selectedServiceId, selectedStaffId, selectedDate], fetchSlots);
watch(selectedServiceId, () => {
  selectedStaffId.value = "";
});

function formatSlot(iso: string) {
  return new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
}

const initials = (name: string) => name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

async function handleSubmit() {
  submitError.value = "";
  submitting.value = true;
  try {
    await api.post(`/public/business/${slug}/appointments`, {
      staffId: selectedStaffId.value,
      serviceId: selectedServiceId.value,
      startTime: selectedSlot.value,
      customer: {
        name: customerName.value,
        phone: customerPhone.value,
        email: customerEmail.value || undefined,
      },
      notes: notes.value || undefined,
    });
    success.value = true;
  } catch (err: any) {
    submitError.value = err?.response?.data?.message ?? "Randevu oluşturulamadı, lütfen tekrar deneyin.";
  } finally {
    submitting.value = false;
  }
}

onMounted(fetchBusiness);
</script>

<template>
  <div class="min-h-screen py-10 px-4 relative overflow-hidden">
    <div class="absolute -top-40 -left-40 w-[28rem] h-[28rem] bg-gold-300/25 rounded-full blur-3xl animate-float-slow pointer-events-none" />
    <div class="absolute -bottom-40 -right-40 w-[28rem] h-[28rem] bg-gold-200/25 rounded-full blur-3xl animate-float-slow pointer-events-none" style="animation-delay: -6s" />

    <div class="max-w-xl mx-auto relative">
      <div v-if="loading" class="text-center text-sm text-gray-500 py-20">Yükleniyor...</div>
      <div v-else-if="notFound" class="text-center text-sm text-gray-500 py-20">İşletme bulunamadı.</div>

      <template v-else-if="business">
        <div class="text-center mb-8 animate-fade-in">
          <div class="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-gold-400 to-gold-600 shadow-glow-lg flex items-center justify-center text-white font-bold text-xl mb-3">
            {{ initials(business.name) }}
          </div>
          <h1 class="font-display text-3xl font-semibold text-gray-900">{{ business.name }}</h1>
          <p v-if="business.address" class="text-sm text-gray-500 mt-2 flex items-center justify-center gap-1">
            <Icon name="map-pin" :size="13" /> {{ business.address }}
          </p>
        </div>

        <div v-if="success" class="bg-white/90 backdrop-blur-xl border border-white shadow-card rounded-2xl p-8 text-center animate-fade-in">
          <div class="w-14 h-14 mx-auto rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200 flex items-center justify-center mb-4">
            <Icon name="check-circle" :size="26" />
          </div>
          <p class="font-display text-lg font-semibold text-emerald-700">Randevu talebiniz alındı!</p>
          <p class="text-sm text-gray-500 mt-2">
            {{ new Date(selectedSlot).toLocaleString("tr-TR") }} tarihine randevunuz oluşturuldu. İşletme onayladığında bilgilendirileceksiniz.
          </p>
        </div>

        <div v-else class="bg-white/90 backdrop-blur-xl border border-white shadow-card rounded-2xl p-6 space-y-6 animate-fade-in">
          <div>
            <label class="flex items-center gap-2 text-sm font-semibold text-gray-900 mb-3">
              <span class="w-5 h-5 rounded-full bg-gradient-to-br from-gold-400 to-gold-600 text-white text-xs font-bold flex items-center justify-center">1</span>
              Hizmet seçin
            </label>
            <div class="grid gap-2">
              <label
                v-for="service in business.services"
                :key="service.id"
                class="flex items-center justify-between border rounded-xl px-4 py-3 text-sm cursor-pointer transition-colors"
                :class="selectedServiceId === service.id ? 'border-gold-400 bg-gold-50 ring-1 ring-gold-300' : 'border-gray-200 hover:border-gray-300'"
              >
                <span class="flex items-center gap-2.5">
                  <input type="radio" :value="service.id" v-model="selectedServiceId" class="accent-gold-600" />
                  <span class="font-medium text-gray-900">{{ service.name }}</span>
                </span>
                <span class="flex items-center gap-2 text-gray-500 text-xs">
                  <span class="inline-flex items-center gap-1"><Icon name="clock" :size="12" />{{ service.durationMinutes }} dk</span>
                  <span class="font-semibold text-gold-700">{{ Number(service.price).toFixed(2) }} ₺</span>
                </span>
              </label>
            </div>
          </div>

          <div v-if="selectedServiceId" class="animate-fade-in">
            <label class="flex items-center gap-2 text-sm font-semibold text-gray-900 mb-3">
              <span class="w-5 h-5 rounded-full bg-gradient-to-br from-gold-400 to-gold-600 text-white text-xs font-bold flex items-center justify-center">2</span>
              Personel seçin
            </label>
            <div class="grid gap-2">
              <label
                v-for="staff in availableStaff"
                :key="staff.id"
                class="flex items-center gap-2.5 border rounded-xl px-4 py-3 text-sm cursor-pointer transition-colors"
                :class="selectedStaffId === staff.id ? 'border-gold-400 bg-gold-50 ring-1 ring-gold-300' : 'border-gray-200 hover:border-gray-300'"
              >
                <input type="radio" :value="staff.id" v-model="selectedStaffId" class="accent-gold-600" />
                <span class="w-7 h-7 rounded-full bg-gold-50 text-gold-700 ring-1 ring-gold-200 flex items-center justify-center text-[11px] font-bold">
                  {{ initials(staff.name) }}
                </span>
                <span class="font-medium text-gray-900">{{ staff.name }}</span>
              </label>
            </div>
          </div>

          <div v-if="selectedStaffId" class="animate-fade-in">
            <label class="flex items-center gap-2 text-sm font-semibold text-gray-900 mb-3">
              <span class="w-5 h-5 rounded-full bg-gradient-to-br from-gold-400 to-gold-600 text-white text-xs font-bold flex items-center justify-center">3</span>
              Tarih ve saat seçin
            </label>
            <input
              v-model="selectedDate"
              type="date"
              :min="todayLocalDateString()"
              class="rounded-lg border border-gray-300 text-gray-900 px-3.5 py-2.5 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-gold-400/60"
            />
            <div v-if="slotsLoading" class="text-sm text-gray-500">Uygun saatler yükleniyor...</div>
            <div v-else-if="slots.length === 0" class="text-sm text-gray-500">Bu tarihte uygun saat yok.</div>
            <div v-else class="flex flex-wrap gap-2">
              <button
                v-for="slot in slots"
                :key="slot"
                type="button"
                class="px-3.5 py-1.5 rounded-lg border text-sm font-medium transition-all"
                :class="selectedSlot === slot ? 'border-gold-500 bg-gradient-to-r from-gold-500 to-gold-600 text-white shadow-glow' : 'border-gray-200 text-gray-700 hover:border-gold-300 hover:bg-gold-50'"
                @click="selectedSlot = slot"
              >
                {{ formatSlot(slot) }}
              </button>
            </div>
          </div>

          <form v-if="selectedSlot" class="space-y-4 border-t border-gray-100 pt-6 animate-fade-in" @submit.prevent="handleSubmit">
            <label class="flex items-center gap-2 text-sm font-semibold text-gray-900 -mb-1">
              <span class="w-5 h-5 rounded-full bg-gradient-to-br from-gold-400 to-gold-600 text-white text-xs font-bold flex items-center justify-center">4</span>
              İletişim bilgileriniz
            </label>
            <input v-model="customerName" required placeholder="Ad soyad" class="w-full rounded-lg border border-gray-300 text-gray-900 placeholder-gray-400 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400/60" />
            <input v-model="customerPhone" required placeholder="Telefon" class="w-full rounded-lg border border-gray-300 text-gray-900 placeholder-gray-400 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400/60" />
            <input v-model="customerEmail" type="email" placeholder="E-posta (opsiyonel)" class="w-full rounded-lg border border-gray-300 text-gray-900 placeholder-gray-400 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400/60" />
            <textarea v-model="notes" rows="2" placeholder="Not (opsiyonel)" class="w-full rounded-lg border border-gray-300 text-gray-900 placeholder-gray-400 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400/60" />

            <p v-if="submitError" class="text-sm text-rose-600">{{ submitError }}</p>

            <button
              type="submit"
              :disabled="submitting"
              class="w-full rounded-lg bg-gradient-to-r from-gold-500 to-gold-600 text-white text-sm font-semibold py-2.5 shadow-glow hover:shadow-glow-lg transition-shadow disabled:opacity-60"
            >
              {{ submitting ? "Gönderiliyor..." : "Randevu al" }}
            </button>
          </form>
        </div>
      </template>
    </div>
  </div>
</template>
