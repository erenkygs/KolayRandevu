import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { api } from "@/lib/api";
import type { AuthUser, Business } from "@/types";

interface AuthResponse {
  token: string;
  user: AuthUser;
  business: Business;
}

export const useAuthStore = defineStore("auth", () => {
  const token = ref<string | null>(localStorage.getItem("ustam_token"));
  const user = ref<AuthUser | null>(JSON.parse(localStorage.getItem("ustam_user") ?? "null"));
  const business = ref<Business | null>(JSON.parse(localStorage.getItem("ustam_business") ?? "null"));

  const isAuthenticated = computed(() => !!token.value);
  const isOwner = computed(() => user.value?.role === "OWNER");

  function persist(data: AuthResponse) {
    token.value = data.token;
    user.value = data.user;
    business.value = data.business;
    localStorage.setItem("ustam_token", data.token);
    localStorage.setItem("ustam_user", JSON.stringify(data.user));
    localStorage.setItem("ustam_business", JSON.stringify(data.business));
  }

  async function login(email: string, password: string) {
    const { data } = await api.post<AuthResponse>("/auth/login", { email, password });
    persist(data);
  }

  async function register(payload: {
    businessName: string;
    ownerName: string;
    email: string;
    password: string;
    phone?: string;
  }) {
    const { data } = await api.post<AuthResponse>("/auth/register", payload);
    persist(data);
  }

  async function updateProfile(payload: { name: string; email?: string; currentPassword?: string }) {
    const { data } = await api.patch<AuthUser>("/auth/me", payload);
    user.value = data;
    localStorage.setItem("ustam_user", JSON.stringify(data));
  }

  function logout() {
    token.value = null;
    user.value = null;
    business.value = null;
    localStorage.removeItem("ustam_token");
    localStorage.removeItem("ustam_user");
    localStorage.removeItem("ustam_business");
  }

  return { token, user, business, isAuthenticated, isOwner, login, register, updateProfile, logout };
});
