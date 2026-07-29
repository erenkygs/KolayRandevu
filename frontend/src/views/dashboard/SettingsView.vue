<script setup lang="ts">
import { ref, onMounted, reactive } from "vue";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth";
import type { WorkingHours } from "@/types";
import Icon from "@/components/ui/Icon.vue";
import PageHeader from "@/components/ui/PageHeader.vue";

const auth = useAuthStore();
const loading = ref(true);
const savingBusiness = ref(false);
const savingHours = ref(false);
const businessError = ref("");
const hoursError = ref("");
const hoursSaved = ref(false);
const copied = ref(false);

const businessForm = reactive({
  name: "",
  phone: "",
  address: "",
});

const dayNames = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];

const hoursForm = ref(
  dayNames.map((_, dayOfWeek) => ({
    dayOfWeek,
    enabled: dayOfWeek !== 0,
    startTime: "09:00",
    endTime: "19:00",
  })),
);

const publicUrl = ref("");

async function fetchBusiness() {
  loading.value = true;
  const { data } = await api.get("/business");
  businessForm.name = data.name;
  businessForm.phone = data.phone ?? "";
  businessForm.address = data.address ?? "";
  publicUrl.value = `${window.location.origin}/b/${data.slug}`;

  const { data: hours } = await api.get<WorkingHours[]>("/business/working-hours");
  hoursForm.value = dayNames.map((_, dayOfWeek) => {
    const existing = hours.find((h) => h.dayOfWeek === dayOfWeek && h.staffId === null);
    return {
      dayOfWeek,
      enabled: !!existing,
      startTime: existing?.startTime ?? "09:00",
      endTime: existing?.endTime ?? "19:00",
    };
  });
  loading.value = false;
}

async function saveBusiness() {
  businessError.value = "";
  savingBusiness.value = true;
  try {
    await api.patch("/business", businessForm);
    if (auth.business) {
      auth.business.name = businessForm.name;
      auth.business.phone = businessForm.phone;
      auth.business.address = businessForm.address;
      localStorage.setItem("ustam_business", JSON.stringify(auth.business));
    }
  } catch {
    businessError.value = "İşletme bilgileri kaydedilemedi.";
  } finally {
    savingBusiness.value = false;
  }
}

async function saveHours() {
  hoursError.value = "";
  hoursSaved.value = false;
  savingHours.value = true;
  try {
    const payload = hoursForm.value
      .filter((d) => d.enabled)
      .map((d) => ({ dayOfWeek: d.dayOfWeek, startTime: d.startTime, endTime: d.endTime }));
    await api.put("/business/working-hours", payload);
    hoursSaved.value = true;
    setTimeout(() => (hoursSaved.value = false), 2500);
  } catch {
    hoursError.value = "Çalışma saatleri kaydedilemedi.";
  } finally {
    savingHours.value = false;
  }
}

function copyPublicUrl() {
  navigator.clipboard.writeText(publicUrl.value);
  copied.value = true;
  setTimeout(() => (copied.value = false), 1500);
}

onMounted(fetchBusiness);
</script>

<template>
  <div class="max-w-2xl">
    <PageHeader title="Ayarlar" subtitle="İşletme bilgilerinizi ve çalışma saatlerinizi yönetin" />

    <div v-if="loading" class="space-y-4">
      <div class="h-40 rounded-2xl bg-white animate-pulse border border-gray-200" />
      <div class="h-40 rounded-2xl bg-white animate-pulse border border-gray-200" />
    </div>

    <div v-else class="space-y-6">
      <section class="relative overflow-hidden rounded-2xl p-6 shadow-glow bg-gradient-to-br from-gold-500 to-gold-700 text-white">
        <div class="absolute -top-16 -right-16 w-56 h-56 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <h2 class="relative text-sm font-semibold flex items-center gap-2 mb-3">
          <Icon name="link" :size="16" /> Halka açık randevu sayfası
        </h2>
        <div class="relative flex items-center gap-2">
          <input readonly :value="publicUrl" class="flex-1 rounded-lg border border-white/25 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder-white/70 focus:outline-none" />
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg bg-white text-gold-800 text-sm font-semibold px-4 py-2.5 hover:bg-gold-50 transition-colors shrink-0"
            @click="copyPublicUrl"
          >
            <Icon :name="copied ? 'check-circle' : 'link'" :size="14" />
            {{ copied ? "Kopyalandı" : "Kopyala" }}
          </button>
        </div>
      </section>

      <form class="bg-white border border-gray-200 rounded-2xl p-6 space-y-4 shadow-soft" @submit.prevent="saveBusiness">
        <h2 class="text-sm font-semibold text-gray-900 flex items-center gap-2">
          <Icon name="sliders" :size="16" class="text-gold-600" /> İşletme bilgileri
        </h2>
        <p v-if="!auth.isOwner" class="text-xs text-gray-500 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
          Bu bilgileri yalnızca işletme sahibi düzenleyebilir.
        </p>
        <fieldset :disabled="!auth.isOwner" class="space-y-4 disabled:opacity-50">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1.5">İşletme adı</label>
            <input v-model="businessForm.name" required class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1.5 flex items-center gap-1"><Icon name="phone" :size="13" /> Telefon</label>
            <input v-model="businessForm.phone" class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1.5 flex items-center gap-1"><Icon name="map-pin" :size="13" /> Adres</label>
            <textarea v-model="businessForm.address" rows="2" class="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow" />
          </div>
        </fieldset>
        <p v-if="businessError" class="text-sm text-rose-600">{{ businessError }}</p>
        <button
          v-if="auth.isOwner"
          type="submit"
          :disabled="savingBusiness"
          class="rounded-lg bg-gradient-to-r from-gold-500 to-gold-600 text-white text-sm font-semibold px-5 py-2.5 shadow-glow hover:shadow-glow-lg transition-shadow disabled:opacity-60"
        >
          {{ savingBusiness ? "Kaydediliyor..." : "Kaydet" }}
        </button>
      </form>

      <form class="bg-white border border-gray-200 rounded-2xl p-6 space-y-3 shadow-soft" @submit.prevent="saveHours">
        <h2 class="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-2">
          <Icon name="clock" :size="16" class="text-gold-600" /> Çalışma saatleri
        </h2>
        <p v-if="!auth.isOwner" class="text-xs text-gray-500 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 mb-1">
          Çalışma saatlerini yalnızca işletme sahibi düzenleyebilir.
        </p>
        <fieldset :disabled="!auth.isOwner" class="space-y-3 disabled:opacity-50">
          <div
            v-for="day in hoursForm"
            :key="day.dayOfWeek"
            class="flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors"
            :class="day.enabled ? 'bg-gold-50/60' : ''"
          >
            <label class="flex items-center gap-2 w-32 text-sm text-gray-700 cursor-pointer">
              <input type="checkbox" v-model="day.enabled" class="accent-gold-600" />
              {{ dayNames[day.dayOfWeek] }}
            </label>
            <input v-model="day.startTime" type="time" :disabled="!day.enabled" class="rounded-lg border border-gray-300 text-gray-900 px-2.5 py-1.5 text-sm disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-gold-400/60" />
            <span class="text-sm text-gray-400">—</span>
            <input v-model="day.endTime" type="time" :disabled="!day.enabled" class="rounded-lg border border-gray-300 text-gray-900 px-2.5 py-1.5 text-sm disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-gold-400/60" />
          </div>
        </fieldset>
        <p v-if="hoursError" class="text-sm text-rose-600">{{ hoursError }}</p>
        <p v-if="hoursSaved" class="text-sm text-emerald-600 flex items-center gap-1"><Icon name="check-circle" :size="14" /> Çalışma saatleri kaydedildi.</p>
        <button
          v-if="auth.isOwner"
          type="submit"
          :disabled="savingHours"
          class="rounded-lg bg-gradient-to-r from-gold-500 to-gold-600 text-white text-sm font-semibold px-5 py-2.5 shadow-glow hover:shadow-glow-lg transition-shadow disabled:opacity-60"
        >
          {{ savingHours ? "Kaydediliyor..." : "Kaydet" }}
        </button>
      </form>
    </div>
  </div>
</template>
