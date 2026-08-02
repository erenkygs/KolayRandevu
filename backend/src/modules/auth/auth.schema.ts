import { z } from "zod";

export const registerSchema = z.object({
  businessName: z.string().trim().min(2, "İşletme adı en az 2 karakter olmalı."),
  ownerName: z.string().trim().min(2, "Ad soyad en az 2 karakter olmalı."),
  email: z.string().trim().toLowerCase().email("Geçerli bir e-posta girin."),
  password: z.string().min(8, "Şifre en az 8 karakter olmalı."),
  phone: z.string().trim().optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Geçerli bir e-posta girin."),
  password: z.string().min(1, "Şifre gerekli."),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const updateMeSchema = z.object({
  name: z.string().trim().min(2, "Ad soyad en az 2 karakter olmalı."),
  email: z.string().trim().toLowerCase().email("Geçerli bir e-posta girin.").optional(),
  currentPassword: z.string().optional(),
});

export type UpdateMeInput = z.infer<typeof updateMeSchema>;
