import { FastifyInstance } from "fastify";
import { createCustomerSchema, updateCustomerSchema } from "./customer.schema";

export async function customerRoutes(app: FastifyInstance) {
  app.addHook("preHandler", app.authenticate);

  app.get("/", async (request) => {
    const { search } = request.query as { search?: string };
    return app.prisma.customer.findMany({
      where: {
        businessId: request.user.businessId,
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { phone: { contains: search } },
              ],
            }
          : {}),
      },
      include: { packages: { where: { status: "ACTIVE" } } },
      orderBy: { createdAt: "desc" },
    });
  });

  app.get("/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const customer = await app.prisma.customer.findFirst({
      where: { id, businessId: request.user.businessId },
      include: {
        appointments: { orderBy: { startTime: "desc" }, take: 20 },
        packages: { orderBy: { purchasedAt: "desc" } },
      },
    });
    if (!customer) return reply.notFound("Müşteri bulunamadı.");
    return customer;
  });

  app.post("/", async (request, reply) => {
    const input = createCustomerSchema.parse(request.body);

    const existing = await app.prisma.customer.findUnique({
      where: { businessId_phone: { businessId: request.user.businessId, phone: input.phone } },
    });
    if (existing) return reply.status(409).send(existing);

    const customer = await app.prisma.customer.create({
      data: { ...input, businessId: request.user.businessId },
    });
    return reply.status(201).send(customer);
  });

  app.patch("/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const input = updateCustomerSchema.parse(request.body);

    const existing = await app.prisma.customer.findFirst({
      where: { id, businessId: request.user.businessId },
    });
    if (!existing) return reply.notFound("Müşteri bulunamadı.");

    return app.prisma.customer.update({ where: { id }, data: input });
  });

  app.delete("/:id", { preHandler: [app.requireRole(["OWNER"])] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await app.prisma.customer.findFirst({
      where: { id, businessId: request.user.businessId },
    });
    if (!existing) return reply.notFound("Müşteri bulunamadı.");

    await app.prisma.customer.delete({ where: { id } });
    return reply.status(204).send();
  });
}
