import { FastifyInstance } from "fastify";
import { purchaseCustomerPackageSchema, listCustomerPackagesQuerySchema } from "./customerPackage.schema";
import { CustomerPackageService } from "./customerPackage.service";

export async function customerPackageRoutes(app: FastifyInstance) {
  app.addHook("preHandler", app.authenticate);
  const service = new CustomerPackageService(app);

  app.get("/", async (request) => {
    const query = listCustomerPackagesQuerySchema.parse(request.query);
    return service.list(request.user.businessId, query);
  });

  app.get("/:id", async (request) => {
    const { id } = request.params as { id: string };
    return service.get(request.user.businessId, id);
  });

  app.post("/", async (request, reply) => {
    const input = purchaseCustomerPackageSchema.parse(request.body);
    const customerPackage = await service.purchase(request.user.businessId, input);
    return reply.status(201).send(customerPackage);
  });

  app.delete("/:id", { preHandler: [app.requireRole(["OWNER"])] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    await service.remove(request.user.businessId, id);
    return reply.status(204).send();
  });
}
