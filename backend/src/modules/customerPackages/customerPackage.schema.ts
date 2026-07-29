import { z } from "zod";

export const purchaseCustomerPackageSchema = z.object({
  customerId: z.string().uuid(),
  packageId: z.string().uuid(),
});

export type PurchaseCustomerPackageInput = z.infer<typeof purchaseCustomerPackageSchema>;

export const listCustomerPackagesQuerySchema = z.object({
  customerId: z.string().uuid().optional(),
  status: z.enum(["ACTIVE", "EXPIRED", "COMPLETED"]).optional(),
});

export type ListCustomerPackagesQuery = z.infer<typeof listCustomerPackagesQuerySchema>;
