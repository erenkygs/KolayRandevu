import { z } from "zod";

const inlineCustomerSchema = z.object({
  name: z.string().trim().min(2),
  phone: z.string().trim().min(7),
  email: z.string().trim().toLowerCase().email().optional(),
});

export const createAppointmentSchema = z
  .object({
    staffId: z.string().uuid(),
    serviceId: z.string().uuid(),
    startTime: z.string().datetime({ message: "startTime ISO 8601 formatında olmalı." }),
    customerId: z.string().uuid().optional(),
    customer: inlineCustomerSchema.optional(),
    customerPackageId: z.string().uuid().optional(),
    notes: z.string().trim().optional(),
  })
  .refine((data) => data.customerId || data.customer, {
    message: "customerId ya da customer bilgisi gerekli.",
    path: ["customerId"],
  });

export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;

export const updateAppointmentSchema = z.object({
  staffId: z.string().uuid().optional(),
  serviceId: z.string().uuid().optional(),
  startTime: z.string().datetime().optional(),
  status: z.enum(["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED", "NO_SHOW"]).optional(),
  notes: z.string().trim().optional(),
});

export type UpdateAppointmentInput = z.infer<typeof updateAppointmentSchema>;

export const listAppointmentsQuerySchema = z.object({
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  staffId: z.string().uuid().optional(),
  status: z.enum(["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED", "NO_SHOW"]).optional(),
});

export type ListAppointmentsQuery = z.infer<typeof listAppointmentsQuerySchema>;
