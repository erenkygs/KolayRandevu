<script setup lang="ts">
import { ref } from "vue";
import { useRouter, useRoute } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import axios from "axios";
import Icon from "@/components/ui/Icon.vue";
import { APP_VERSION } from "@/lib/version";

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();

const email = ref("");
const password = ref("");
const error = ref("");
const loading = ref(false);

const DEMO_EMAIL = "ahmet@ustamrandevu.test";
const DEMO_PASSWORD = "password123";

function fillDemoCredentials() {
  email.value = DEMO_EMAIL;
  password.value = DEMO_PASSWORD;
}

async function handleSubmit() {
  error.value = "";
  loading.value = true;
  try {
    await auth.login(email.value, password.value);
    const redirect = (route.query.redirect as string) || "/dashboard";
    router.push(redirect);
  } catch (err) {
    if (axios.isAxiosError(err) && err.response?.data?.message) {
      error.value = err.response.data.message;
    } else {
      error.value = "Giriş yapılamadı. Lütfen tekrar deneyin.";
    }
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center px-4 relative overflow-hidden">
    <div class="absolute -top-40 -left-40 w-[28rem] h-[28rem] bg-gold-300/25 rounded-full blur-3xl animate-float-slow pointer-events-none" />
    <div class="absolute -bottom-40 -right-40 w-[28rem] h-[28rem] bg-gold-200/25 rounded-full blur-3xl animate-float-slow pointer-events-none" style="animation-delay: -6s" />

    <div class="w-full max-w-sm relative animate-fade-in">
      <div class="text-center mb-6">
        <div class="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-gold-400 to-gold-600 shadow-glow-lg flex items-center justify-center text-white mb-4">
          <Icon name="scissors" :size="24" />
        </div>
        <p class="font-display text-2xl font-semibold text-gray-900">Ustam Randevu</p>
      </div>

      <div class="bg-white/90 backdrop-blur-xl rounded-2xl shadow-card border border-white p-8">
        <p class="text-sm text-gray-500 mb-6">İşletme panelinize giriş yapın</p>

        <form class="space-y-4" @submit.prevent="handleSubmit">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1.5">E-posta</label>
            <div class="relative">
              <Icon name="mail" :size="16" class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                v-model="email"
                type="email"
                required
                class="w-full rounded-lg border border-gray-300 pl-9 pr-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow"
              />
            </div>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1.5">Şifre</label>
            <div class="relative">
              <Icon name="lock" :size="16" class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                v-model="password"
                type="password"
                required
                class="w-full rounded-lg border border-gray-300 pl-9 pr-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gold-400/60 focus:border-gold-400 transition-shadow"
              />
            </div>
          </div>

          <p v-if="error" class="text-sm text-rose-600">{{ error }}</p>

          <button
            type="submit"
            :disabled="loading"
            class="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-gold-500 to-gold-600 text-white text-sm font-semibold py-2.5 shadow-glow hover:shadow-glow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all disabled:opacity-60 disabled:translate-y-0"
          >
            {{ loading ? "Giriş yapılıyor..." : "Giriş yap" }}
            <Icon v-if="!loading" name="arrow-right" :size="15" />
          </button>
        </form>
      </div>

      <p class="text-sm text-gray-500 mt-6 text-center">
        Hesabınız yok mu?
        <router-link :to="{ name: 'register' }" class="text-gold-700 font-semibold hover:text-gold-800 hover:underline">
          İşletmenizi kaydedin
        </router-link>
      </p>

      <div class="mt-6 rounded-xl border border-dashed border-gray-300 bg-white/60 px-4 py-3 text-center">
        <p class="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Deneme hesabı</p>
        <p class="text-xs text-gray-500">
          {{ DEMO_EMAIL }} · {{ DEMO_PASSWORD }}
        </p>
        <button
          type="button"
          class="mt-2 text-xs font-semibold text-gold-700 hover:text-gold-800 hover:underline"
          @click="fillDemoCredentials"
        >
          Bilgileri doldur
        </button>
      </div>

      <p class="text-[11px] text-gray-400 text-center mt-4">v{{ APP_VERSION }}</p>
    </div>
  </div>
</template>
