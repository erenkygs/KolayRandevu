export type UserRole = "OWNER" | "STAFF";

export type AppointmentStatus = "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED" | "NO_SHOW";

export interface Business {
  id: string;
  name: string;
  slug: string;
  phone: string | null;
  address: string | null;
  timezone: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  businessId: string;
}

export interface Staff {
  id: string;
  businessId: string;
  name: string;
  phone: string | null;
  avatarUrl: string | null;
  active: boolean;
  services?: Service[];
}

export interface Service {
  id: string;
  businessId: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  price: string;
  active: boolean;
  staff?: Staff[];
}

export interface Customer {
  id: string;
  businessId: string;
  name: string;
  phone: string;
  email: string | null;
  notes: string | null;
  loyaltyPoints: number;
  createdAt: string;
  packages?: CustomerPackage[];
}

export type CustomerPackageStatus = "ACTIVE" | "EXPIRED" | "COMPLETED";

export interface ServicePackage {
  id: string;
  businessId: string;
  serviceId: string;
  name: string;
  totalSessions: number;
  price: string;
  validityDays: number | null;
  active: boolean;
  service?: Service;
}

export interface CustomerPackage {
  id: string;
  businessId: string;
  customerId: string;
  packageId: string;
  serviceId: string;
  packageName: string;
  totalSessions: number;
  remainingSessions: number;
  price: string;
  status: CustomerPackageStatus;
  purchasedAt: string;
  expiresAt: string | null;
  customer?: Customer;
  package?: ServicePackage;
}

export interface Appointment {
  id: string;
  businessId: string;
  staffId: string;
  serviceId: string;
  customerId: string;
  customerPackageId: string | null;
  startTime: string;
  endTime: string;
  status: AppointmentStatus;
  notes: string | null;
  staff?: Staff;
  service?: Service;
  customer?: Customer;
  customerPackage?: CustomerPackage;
}

export interface WorkingHours {
  id: string;
  businessId: string;
  staffId: string | null;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}
