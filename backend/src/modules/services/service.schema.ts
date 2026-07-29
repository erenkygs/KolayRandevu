import { z } from "zod";

export const createServiceSchema = z.object({
  name: z.string().trim().min(2, "Hizmet adı en az 2 karakter olmalı."),
  description: z.string().trim().optional(),
  durationMinutes: z.number().int().positive("Süre pozitif olmalı."),
  price: z.number().nonnegative("Fiyat negatif olamaz."),
  staffIds: z.array(z.string().uuid()).optional(),
});

export type CreateServiceInput = z.infer<typeof createServiceSchema>;

export const updateServiceSchema = z.object({
  name: z.string().trim().min(2).optional(),
  description: z.string().trim().optional(),
  durationMinutes: z.number().int().positive().optional(),
  price: z.number().nonnegative().optional(),
  active: z.boolean().optional(),
  staffIds: z.array(z.string().uuid()).optional(),
});

export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
