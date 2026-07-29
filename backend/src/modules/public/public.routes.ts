import { FastifyInstance } from "fastify";
import { availabilityQuerySchema, publicCreateAppointmentSchema } from "./public.schema";
import { PublicService } from "./public.service";

export async function publicRoutes(app: FastifyInstance) {
  const service = new PublicService(app);

  app.get("/business/:slug", async (request) => {
    const { slug } = request.params as { slug: string };
    return service.getBusiness(slug);
  });

  app.get("/business/:slug/availability", async (request) => {
    const { slug } = request.params as { slug: string };
    const query = availabilityQuerySchema.parse(request.query);
    return service.getAvailability(slug, query);
  });

  app.post("/business/:slug/appointments", async (request, reply) => {
    const { slug } = request.params as { slug: string };
    const input = publicCreateAppointmentSchema.parse(request.body);
    const appointment = await service.createAppointment(slug, input);
    return reply.status(201).send(appointment);
  });
}
