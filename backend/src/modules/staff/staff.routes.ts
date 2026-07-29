import { FastifyInstance } from "fastify";
import { createStaffSchema, updateStaffSchema } from "./staff.schema";

export async function staffRoutes(app: FastifyInstance) {
  app.addHook("preHandler", app.authenticate);

  app.get("/", async (request) => {
    return app.prisma.staff.findMany({
      where: { businessId: request.user.businessId },
      include: { services: true },
      orderBy: { createdAt: "asc" },
    });
  });

  app.get("/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const staff = await app.prisma.staff.findFirst({
      where: { id, businessId: request.user.businessId },
      include: { services: true },
    });
    if (!staff) return reply.notFound("Personel bulunamadı.");
    return staff;
  });

  app.post("/", { preHandler: [app.requireRole(["OWNER"])] }, async (request, reply) => {
    const input = createStaffSchema.parse(request.body);
    const { serviceIds, ...data } = input;

    const staff = await app.prisma.staff.create({
      data: {
        ...data,
        businessId: request.user.businessId,
        services: serviceIds ? { connect: serviceIds.map((id) => ({ id })) } : undefined,
      },
      include: { services: true },
    });
    return reply.status(201).send(staff);
  });

  app.patch("/:id", { preHandler: [app.requireRole(["OWNER"])] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const input = updateStaffSchema.parse(request.body);
    const { serviceIds, ...data } = input;

    const existing = await app.prisma.staff.findFirst({
      where: { id, businessId: request.user.businessId },
    });
    if (!existing) return reply.notFound("Personel bulunamadı.");

    const staff = await app.prisma.staff.update({
      where: { id },
      data: {
        ...data,
        services: serviceIds ? { set: serviceIds.map((sid) => ({ id: sid })) } : undefined,
      },
      include: { services: true },
    });
    return staff;
  });

  app.delete("/:id", { preHandler: [app.requireRole(["OWNER"])] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await app.prisma.staff.findFirst({
      where: { id, businessId: request.user.businessId },
    });
    if (!existing) return reply.notFound("Personel bulunamadı.");

    await app.prisma.staff.delete({ where: { id } });
    return reply.status(204).send();
  });
}
