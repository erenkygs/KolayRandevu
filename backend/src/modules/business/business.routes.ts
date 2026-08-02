import { FastifyInstance } from "fastify";
import { updateBusinessSchema, replaceWorkingHoursSchema } from "./business.schema";

export async function businessRoutes(app: FastifyInstance) {
  app.addHook("preHandler", app.authenticate);

  app.get("/", async (request) => {
    return app.prisma.business.findUniqueOrThrow({ where: { id: request.user.businessId } });
  });

  app.patch("/", { preHandler: [app.requireRole(["OWNER"])] }, async (request, reply) => {
    const input = updateBusinessSchema.parse(request.body);

    if (input.slug) {
      const existing = await app.prisma.business.findUnique({ where: { slug: input.slug } });
      if (existing && existing.id !== request.user.businessId) {
        return reply.conflict("Bu adres zaten kullanılıyor.");
      }
    }

    return app.prisma.business.update({
      where: { id: request.user.businessId },
      data: input,
    });
  });

  app.get("/working-hours", async (request) => {
    return app.prisma.workingHours.findMany({
      where: { businessId: request.user.businessId },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    });
  });

  app.put("/working-hours", { preHandler: [app.requireRole(["OWNER"])] }, async (request) => {
    const input = replaceWorkingHoursSchema.parse(request.body);
    const businessId = request.user.businessId;

    return app.prisma.$transaction(async (tx) => {
      await tx.workingHours.deleteMany({ where: { businessId } });
      if (input.length === 0) return [];
      await tx.workingHours.createMany({
        data: input.map((item) => ({ ...item, businessId })),
      });
      return tx.workingHours.findMany({
        where: { businessId },
        orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
      });
    });
  });
}
