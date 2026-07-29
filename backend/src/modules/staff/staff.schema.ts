import { z } from "zod";

export const createStaffSchema = z.object({
  name: z.string().trim().min(2, "Ad soyad en az 2 karakter olmalı."),
  phone: z.string().trim().optional(),
  avatarUrl: z.string().trim().url().optional(),
  serviceIds: z.array(z.string().uuid()).optional(),
});

export type CreateStaffInput = z.infer<typeof createStaffSchema>;

export const updateStaffSchema = z.object({
  name: z.string().trim().min(2).optional(),
  phone: z.string().trim().optional(),
  avatarUrl: z.string().trim().url().optional(),
  active: z.boolean().optional(),
  serviceIds: z.array(z.string().uuid()).optional(),
});

export type UpdateStaffInput = z.infer<typeof updateStaffSchema>;
