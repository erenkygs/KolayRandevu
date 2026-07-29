import { FastifyInstance } from "fastify";
import { PurchaseCustomerPackageInput, ListCustomerPackagesQuery } from "./customerPackage.schema";

export class CustomerPackageService {
  constructor(private readonly app: FastifyInstance) {}

  private get prisma() {
    return this.app.prisma;
  }

  async list(businessId: string, query: ListCustomerPackagesQuery) {
    return this.prisma.customerPackage.findMany({
      where: { businessId, customerId: query.customerId, status: query.status },
      include: { customer: true, package: { include: { service: true } } },
      orderBy: { purchasedAt: "desc" },
    });
  }

  async get(businessId: string, id: string) {
    const customerPackage = await this.prisma.customerPackage.findFirst({
      where: { id, businessId },
      include: { customer: true, package: { include: { service: true } }, appointments: true },
    });
    if (!customerPackage) throw this.app.httpErrors.notFound("Paket bulunamadı.");
    return customerPackage;
  }

  async purchase(businessId: string, input: PurchaseCustomerPackageInput) {
    const pkg = await this.prisma.servicePackage.findFirst({
      where: { id: input.packageId, businessId, active: true },
    });
    if (!pkg) throw this.app.httpErrors.badRequest("Geçersiz paket.");

    const customer = await this.prisma.customer.findFirst({
      where: { id: input.customerId, businessId },
    });
    if (!customer) throw this.app.httpErrors.badRequest("Geçersiz müşteri.");

    const expiresAt = pkg.validityDays
      ? new Date(Date.now() + pkg.validityDays * 24 * 60 * 60_000)
      : null;

    return this.prisma.customerPackage.create({
      data: {
        businessId,
        customerId: input.customerId,
        packageId: pkg.id,
        serviceId: pkg.serviceId,
        packageName: pkg.name,
        totalSessions: pkg.totalSessions,
        remainingSessions: pkg.totalSessions,
        price: pkg.price,
        expiresAt,
      },
      include: { customer: true, package: { include: { service: true } } },
    });
  }

  async remove(businessId: string, id: string) {
    const existing = await this.prisma.customerPackage.findFirst({ where: { id, businessId } });
    if (!existing) throw this.app.httpErrors.notFound("Paket bulunamadı.");
    await this.prisma.customerPackage.delete({ where: { id } });
  }
}
