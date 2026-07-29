import { FastifyInstance } from "fastify";
import { createServiceSchema, updateServiceSchema } from "./service.schema";

export async function serviceRoutes(app: FastifyInstance) {
  app.addHook("preHandler", app.authenticate);

  app.get("/", async (request) => {
    return app.prisma.service.findMany({
      where: { businessId: request.user.businessId },
      include: { staff: true },
      orderBy: { createdAt: "asc" },
    });
  });

  app.get("/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const service = await app.prisma.service.findFirst({
      where: { id, businessId: request.user.businessId },
      include: { staff: true },
    });
    if (!service) return reply.notFound("Hizmet bulunamadı.");
    return service;
  });

  app.post("/", { preHandler: [app.requireRole(["OWNER"])] }, async (request, reply) => {
    const input = createServiceSchema.parse(request.body);
    const { staffIds, ...data } = input;

    const service = await app.prisma.service.create({
      data: {
        ...data,
        businessId: request.user.businessId,
        staff: staffIds ? { connect: staffIds.map((id) => ({ id })) } : undefined,
      },
      include: { staff: true },
    });
    return reply.status(201).send(service);
  });

  app.patch("/:id", { preHandler: [app.requireRole(["OWNER"])] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const input = updateServiceSchema.parse(request.body);
    const { staffIds, ...data } = input;

    const existing = await app.prisma.service.findFirst({
      where: { id, businessId: request.user.businessId },
    });
    if (!existing) return reply.notFound("Hizmet bulunamadı.");

    const service = await app.prisma.service.update({
      where: { id },
      data: {
        ...data,
        staff: staffIds ? { set: staffIds.map((sid) => ({ id: sid })) } : undefined,
      },
      include: { staff: true },
    });
    return service;
  });

  app.delete("/:id", { preHandler: [app.requireRole(["OWNER"])] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await app.prisma.service.findFirst({
      where: { id, businessId: request.user.businessId },
    });
    if (!existing) return reply.notFound("Hizmet bulunamadı.");

    await app.prisma.service.delete({ where: { id } });
    return reply.status(204).send();
  });
}
