import { z } from "zod";

export const updateBusinessSchema = z.object({
  name: z.string().trim().min(2).optional(),
  phone: z.string().trim().optional(),
  address: z.string().trim().optional(),
  timezone: z.string().trim().optional(),
});

export type UpdateBusinessInput = z.infer<typeof updateBusinessSchema>;

export const workingHoursItemSchema = z.object({
  staffId: z.string().uuid().nullable().optional(),
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Saat formatı HH:mm olmalı."),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Saat formatı HH:mm olmalı."),
});

export const replaceWorkingHoursSchema = z.array(workingHoursItemSchema);

export type ReplaceWorkingHoursInput = z.infer<typeof replaceWorkingHoursSchema>;
