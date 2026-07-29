import { FastifyInstance } from "fastify";
import {
  CreateAppointmentInput,
  UpdateAppointmentInput,
  ListAppointmentsQuery,
} from "./appointment.schema";

const TL_PER_LOYALTY_POINT = 10;

export class AppointmentService {
  constructor(private readonly app: FastifyInstance) {}

  private get prisma() {
    return this.app.prisma;
  }

  async list(businessId: string, query: ListAppointmentsQuery) {
    return this.prisma.appointment.findMany({
      where: {
        businessId,
        staffId: query.staffId,
        status: query.status,
        ...(query.from || query.to
          ? {
              startTime: {
                gte: query.from ? new Date(query.from) : undefined,
                lte: query.to ? new Date(query.to) : undefined,
              },
            }
          : {}),
      },
      include: { staff: true, service: true, customer: true, customerPackage: true },
      orderBy: { startTime: "asc" },
    });
  }

  async get(businessId: string, id: string) {
    const appointment = await this.prisma.appointment.findFirst({
      where: { id, businessId },
      include: { staff: true, service: true, customer: true, customerPackage: true },
    });
    if (!appointment) throw this.app.httpErrors.notFound("Randevu bulunamadı.");
    return appointment;
  }

  async create(businessId: string, input: CreateAppointmentInput) {
    const service = await this.prisma.service.findFirst({
      where: { id: input.serviceId, businessId, active: true },
    });
    if (!service) throw this.app.httpErrors.badRequest("Geçersiz hizmet.");

    const staff = await this.prisma.staff.findFirst({
      where: { id: input.staffId, businessId, active: true },
    });
    if (!staff) throw this.app.httpErrors.badRequest("Geçersiz personel.");

    const startTime = new Date(input.startTime);
    const endTime = new Date(startTime.getTime() + service.durationMinutes * 60_000);

    await this.assertNoOverlap(businessId, input.staffId, startTime, endTime);

    let customerId = input.customerId;
    if (!customerId && input.customer) {
      const customer = await this.prisma.customer.upsert({
        where: {
          businessId_phone: { businessId, phone: input.customer.phone },
        },
        update: { name: input.customer.name, email: input.customer.email },
        create: { ...input.customer, businessId },
      });
      customerId = customer.id;
    }
    if (!customerId) throw this.app.httpErrors.badRequest("Müşteri bilgisi eksik.");

    if (input.customerPackageId) {
      await this.consumePackageSession(businessId, customerId, input.customerPackageId, input.serviceId);
    }

    return this.prisma.appointment.create({
      data: {
        businessId,
        staffId: input.staffId,
        serviceId: input.serviceId,
        customerId,
        customerPackageId: input.customerPackageId,
        startTime,
        endTime,
        notes: input.notes,
        status: "PENDING",
      },
      include: { staff: true, service: true, customer: true, customerPackage: true },
    });
  }

  async update(businessId: string, id: string, input: UpdateAppointmentInput) {
    const existing = await this.get(businessId, id);

    const staffId = input.staffId ?? existing.staffId;
    const serviceId = input.serviceId ?? existing.serviceId;

    let startTime = existing.startTime;
    let endTime = existing.endTime;

    if (input.startTime || input.serviceId) {
      const service = await this.prisma.service.findFirst({
        where: { id: serviceId, businessId },
      });
      if (!service) throw this.app.httpErrors.badRequest("Geçersiz hizmet.");

      startTime = input.startTime ? new Date(input.startTime) : existing.startTime;
      endTime = new Date(startTime.getTime() + service.durationMinutes * 60_000);

      await this.assertNoOverlap(businessId, staffId, startTime, endTime, id);
    }

    const nextStatus = input.status ?? existing.status;

    if (existing.customerPackageId && existing.status !== "CANCELLED" && nextStatus === "CANCELLED") {
      await this.restorePackageSession(existing.customerPackageId);
    }

    if (existing.status !== "COMPLETED" && nextStatus === "COMPLETED") {
      await this.awardLoyaltyPoints(existing.customerId, existing.serviceId);
    }

    return this.prisma.appointment.update({
      where: { id },
      data: {
        staffId,
        serviceId,
        startTime,
        endTime,
        status: nextStatus,
        notes: input.notes ?? existing.notes,
      },
      include: { staff: true, service: true, customer: true, customerPackage: true },
    });
  }

  async remove(businessId: string, id: string) {
    const existing = await this.get(businessId, id);
    if (existing.customerPackageId && existing.status !== "CANCELLED") {
      await this.restorePackageSession(existing.customerPackageId);
    }
    await this.prisma.appointment.delete({ where: { id } });
  }

  private async consumePackageSession(
    businessId: string,
    customerId: string,
    customerPackageId: string,
    serviceId: string,
  ) {
    const customerPackage = await this.prisma.customerPackage.findFirst({
      where: { id: customerPackageId, businessId, customerId },
    });
    if (!customerPackage) throw this.app.httpErrors.badRequest("Geçersiz paket.");
    if (customerPackage.serviceId !== serviceId) {
      throw this.app.httpErrors.badRequest("Bu paket seçilen hizmet için kullanılamaz.");
    }
    if (customerPackage.status !== "ACTIVE" || customerPackage.remainingSessions <= 0) {
      throw this.app.httpErrors.badRequest("Bu paketin kullanılabilir seansı kalmadı.");
    }
    if (customerPackage.expiresAt && customerPackage.expiresAt < new Date()) {
      throw this.app.httpErrors.badRequest("Bu paketin süresi dolmuş.");
    }

    const remainingSessions = customerPackage.remainingSessions - 1;
    await this.prisma.customerPackage.update({
      where: { id: customerPackageId },
      data: {
        remainingSessions,
        status: remainingSessions === 0 ? "COMPLETED" : "ACTIVE",
      },
    });
  }

  private async restorePackageSession(customerPackageId: string) {
    const customerPackage = await this.prisma.customerPackage.findUnique({
      where: { id: customerPackageId },
    });
    if (!customerPackage) return;

    const remainingSessions = Math.min(customerPackage.remainingSessions + 1, customerPackage.totalSessions);
    const isExpired = customerPackage.expiresAt && customerPackage.expiresAt < new Date();

    await this.prisma.customerPackage.update({
      where: { id: customerPackageId },
      data: {
        remainingSessions,
        status: isExpired ? "EXPIRED" : "ACTIVE",
      },
    });
  }

  private async awardLoyaltyPoints(customerId: string, serviceId: string) {
    const service = await this.prisma.service.findUnique({ where: { id: serviceId } });
    if (!service) return;

    const points = Math.floor(Number(service.price) / TL_PER_LOYALTY_POINT);
    if (points <= 0) return;

    await this.prisma.customer.update({
      where: { id: customerId },
      data: { loyaltyPoints: { increment: points } },
    });
  }

  private async assertNoOverlap(
    businessId: string,
    staffId: string,
    startTime: Date,
    endTime: Date,
    excludeId?: string,
  ) {
    const conflict = await this.prisma.appointment.findFirst({
      where: {
        businessId,
        staffId,
        id: excludeId ? { not: excludeId } : undefined,
        status: { not: "CANCELLED" },
        startTime: { lt: endTime },
        endTime: { gt: startTime },
      },
    });
    if (conflict) {
      throw this.app.httpErrors.conflict("Bu personelin seçilen saatte başka bir randevusu var.");
    }
  }
}
