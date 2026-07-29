import { FastifyInstance } from "fastify";
import {
  createAppointmentSchema,
  updateAppointmentSchema,
  listAppointmentsQuerySchema,
} from "./appointment.schema";
import { AppointmentService } from "./appointment.service";

export async function appointmentRoutes(app: FastifyInstance) {
  app.addHook("preHandler", app.authenticate);
  const service = new AppointmentService(app);

  app.get("/", async (request) => {
    const query = listAppointmentsQuerySchema.parse(request.query);
    return service.list(request.user.businessId, query);
  });

  app.get("/:id", async (request) => {
    const { id } = request.params as { id: string };
    return service.get(request.user.businessId, id);
  });

  app.post("/", async (request, reply) => {
    const input = createAppointmentSchema.parse(request.body);
    const appointment = await service.create(request.user.businessId, input);
    return reply.status(201).send(appointment);
  });

  app.patch("/:id", async (request) => {
    const { id } = request.params as { id: string };
    const input = updateAppointmentSchema.parse(request.body);
    return service.update(request.user.businessId, id, input);
  });

  app.delete("/:id", { preHandler: [app.requireRole(["OWNER"])] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    await service.remove(request.user.businessId, id);
    return reply.status(204).send();
  });
}
