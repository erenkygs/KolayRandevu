import { FastifyInstance } from "fastify";
import { registerSchema, loginSchema, updateMeSchema } from "./auth.schema";
import { AuthService } from "./auth.service";

export async function authRoutes(app: FastifyInstance) {
  const authService = new AuthService(app);

  app.post("/register", async (request, reply) => {
    const input = registerSchema.parse(request.body);
    const result = await authService.register(input);
    return reply.status(201).send(result);
  });

  app.post("/login", async (request, reply) => {
    const input = loginSchema.parse(request.body);
    const result = await authService.login(input);
    return reply.send(result);
  });

  app.get("/me", { preHandler: [app.authenticate] }, async (request) => {
    return authService.me(request.user.sub);
  });

  app.patch("/me", { preHandler: [app.authenticate] }, async (request) => {
    const input = updateMeSchema.parse(request.body);
    return authService.updateMe(request.user.sub, input);
  });
}
