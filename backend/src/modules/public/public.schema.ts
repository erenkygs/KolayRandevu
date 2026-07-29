import { z } from "zod";

export const availabilityQuerySchema = z.object({
  staffId: z.string().uuid(),
  serviceId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date YYYY-MM-DD formatında olmalı."),
});

export type AvailabilityQuery = z.infer<typeof availabilityQuerySchema>;

export const publicCreateAppointmentSchema = z.object({
  staffId: z.string().uuid(),
  serviceId: z.string().uuid(),
  startTime: z.string().datetime(),
  customer: z.object({
    name: z.string().trim().min(2),
    phone: z.string().trim().min(7),
    email: z.string().trim().toLowerCase().email().optional(),
  }),
  notes: z.string().trim().optional(),
});

export type PublicCreateAppointmentInput = z.infer<typeof publicCreateAppointmentSchema>;
