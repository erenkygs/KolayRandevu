import { FastifyInstance } from "fastify";
import { createServicePackageSchema, updateServicePackageSchema } from "./package.schema";

export async function packageRoutes(app: FastifyInstance) {
  app.addHook("preHandler", app.authenticate);

  app.get("/", async (request) => {
    const { serviceId } = request.query as { serviceId?: string };
    return app.prisma.servicePackage.findMany({
      where: { businessId: request.user.businessId, serviceId },
      include: { service: true },
      orderBy: { createdAt: "asc" },
    });
  });

  app.get("/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const pkg = await app.prisma.servicePackage.findFirst({
      where: { id, businessId: request.user.businessId },
      include: { service: true },
    });
    if (!pkg) return reply.notFound("Paket bulunamadı.");
    return pkg;
  });

  app.post("/", { preHandler: [app.requireRole(["OWNER"])] }, async (request, reply) => {
    const input = createServicePackageSchema.parse(request.body);

    const service = await app.prisma.service.findFirst({
      where: { id: input.serviceId, businessId: request.user.businessId },
    });
    if (!service) return reply.badRequest("Geçersiz hizmet.");

    const pkg = await app.prisma.servicePackage.create({
      data: { ...input, businessId: request.user.businessId },
      include: { service: true },
    });
    return reply.status(201).send(pkg);
  });

  app.patch("/:id", { preHandler: [app.requireRole(["OWNER"])] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const input = updateServicePackageSchema.parse(request.body);

    const existing = await app.prisma.servicePackage.findFirst({
      where: { id, businessId: request.user.businessId },
    });
    if (!existing) return reply.notFound("Paket bulunamadı.");

    const pkg = await app.prisma.servicePackage.update({
      where: { id },
      data: input,
      include: { service: true },
    });
    return pkg;
  });

  app.delete("/:id", { preHandler: [app.requireRole(["OWNER"])] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await app.prisma.servicePackage.findFirst({
      where: { id, businessId: request.user.businessId },
    });
    if (!existing) return reply.notFound("Paket bulunamadı.");

    await app.prisma.servicePackage.delete({ where: { id } });
    return reply.status(204).send();
  });
}
