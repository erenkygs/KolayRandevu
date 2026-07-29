import { FastifyInstance } from "fastify";
import { AvailabilityQuery, PublicCreateAppointmentInput } from "./public.schema";

const SLOT_STEP_MINUTES = 15;

export class PublicService {
  constructor(private readonly app: FastifyInstance) {}

  private get prisma() {
    return this.app.prisma;
  }

  async getBusiness(slug: string) {
    const business = await this.prisma.business.findUnique({
      where: { slug },
      include: {
        services: {
          where: { active: true },
          orderBy: { name: "asc" },
          include: { staff: { where: { active: true } } },
        },
        staff: { where: { active: true }, orderBy: { name: "asc" } },
      },
    });
    if (!business) throw this.app.httpErrors.notFound("İşletme bulunamadı.");
    return business;
  }

  async getAvailability(slug: string, query: AvailabilityQuery) {
    const business = await this.getBusiness(slug);

    const service = await this.prisma.service.findFirst({
      where: { id: query.serviceId, businessId: business.id, active: true },
    });
    if (!service) throw this.app.httpErrors.badRequest("Geçersiz hizmet.");

    const staff = await this.prisma.staff.findFirst({
      where: { id: query.staffId, businessId: business.id, active: true },
    });
    if (!staff) throw this.app.httpErrors.badRequest("Geçersiz personel.");

    // Business timezone conversion is not applied here; slots are computed against
    // naive local time, matching how WorkingHours "HH:mm" values are entered.
    const dayStart = new Date(`${query.date}T00:00:00`);
    const dayOfWeek = dayStart.getDay();

    const hours = await this.prisma.workingHours.findMany({
      where: {
        businessId: business.id,
        dayOfWeek,
        OR: [{ staffId: query.staffId }, { staffId: null }],
      },
    });
    const staffHours = hours.filter((h) => h.staffId === query.staffId);
    const applicable = staffHours.length > 0 ? staffHours : hours.filter((h) => h.staffId === null);
    if (applicable.length === 0) return { slots: [] };

    const existingAppointments = await this.prisma.appointment.findMany({
      where: {
        businessId: business.id,
        staffId: query.staffId,
        status: { not: "CANCELLED" },
        startTime: { gte: dayStart, lt: new Date(dayStart.getTime() + 24 * 60 * 60_000) },
      },
    });

    const now = new Date();
    const slots: string[] = [];

    for (const window of applicable) {
      const windowStart = new Date(`${query.date}T${window.startTime}:00`);
      const windowEnd = new Date(`${query.date}T${window.endTime}:00`);

      for (
        let slotStart = new Date(windowStart);
        slotStart.getTime() + service.durationMinutes * 60_000 <= windowEnd.getTime();
        slotStart = new Date(slotStart.getTime() + SLOT_STEP_MINUTES * 60_000)
      ) {
        const slotEnd = new Date(slotStart.getTime() + service.durationMinutes * 60_000);
        if (slotStart < now) continue;

        const overlaps = existingAppointments.some(
          (appt) => slotStart < appt.endTime && slotEnd > appt.startTime,
        );
        if (!overlaps) slots.push(slotStart.toISOString());
      }
    }

    return { slots };
  }

  async createAppointment(slug: string, input: PublicCreateAppointmentInput) {
    const business = await this.getBusiness(slug);

    const service = await this.prisma.service.findFirst({
      where: { id: input.serviceId, businessId: business.id, active: true },
    });
    if (!service) throw this.app.httpErrors.badRequest("Geçersiz hizmet.");

    const staff = await this.prisma.staff.findFirst({
      where: { id: input.staffId, businessId: business.id, active: true },
    });
    if (!staff) throw this.app.httpErrors.badRequest("Geçersiz personel.");

    const startTime = new Date(input.startTime);
    const endTime = new Date(startTime.getTime() + service.durationMinutes * 60_000);

    if (startTime < new Date()) {
      throw this.app.httpErrors.badRequest("Geçmiş bir saat için randevu oluşturulamaz.");
    }

    const conflict = await this.prisma.appointment.findFirst({
      where: {
        businessId: business.id,
        staffId: input.staffId,
        status: { not: "CANCELLED" },
        startTime: { lt: endTime },
        endTime: { gt: startTime },
      },
    });
    if (conflict) throw this.app.httpErrors.conflict("Bu saat için randevu alınmış.");

    const customer = await this.prisma.customer.upsert({
      where: { businessId_phone: { businessId: business.id, phone: input.customer.phone } },
      update: { name: input.customer.name, email: input.customer.email },
      create: { ...input.customer, businessId: business.id },
    });

    return this.prisma.appointment.create({
      data: {
        businessId: business.id,
        staffId: input.staffId,
        serviceId: input.serviceId,
        customerId: customer.id,
        startTime,
        endTime,
        notes: input.notes,
        status: "PENDING",
      },
      include: { staff: true, service: true, customer: true },
    });
  }
}
