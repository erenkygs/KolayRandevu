import { z } from "zod";

export const createServicePackageSchema = z.object({
  serviceId: z.string().uuid(),
  name: z.string().trim().min(2, "Paket adı en az 2 karakter olmalı."),
  totalSessions: z.number().int().positive("Seans sayısı pozitif olmalı."),
  price: z.number().nonnegative("Fiyat negatif olamaz."),
  validityDays: z.number().int().positive().optional(),
});

export type CreateServicePackageInput = z.infer<typeof createServicePackageSchema>;

export const updateServicePackageSchema = z.object({
  name: z.string().trim().min(2).optional(),
  totalSessions: z.number().int().positive().optional(),
  price: z.number().nonnegative().optional(),
  validityDays: z.number().int().positive().nullable().optional(),
  active: z.boolean().optional(),
});

export type UpdateServicePackageInput = z.infer<typeof updateServicePackageSchema>;
