import Fastify, { FastifyError, FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import sensible from "@fastify/sensible";
import { ZodError } from "zod";
import { env } from "./config/env";
import prismaPlugin from "./plugins/prisma";
import authPlugin from "./plugins/auth";
import { authRoutes } from "./modules/auth/auth.routes";
import { businessRoutes } from "./modules/business/business.routes";
import { staffRoutes } from "./modules/staff/staff.routes";
import { serviceRoutes } from "./modules/services/service.routes";
import { customerRoutes } from "./modules/customers/customer.routes";
import { appointmentRoutes } from "./modules/appointments/appointment.routes";
import { packageRoutes } from "./modules/packages/package.routes";
import { customerPackageRoutes } from "./modules/customerPackages/customerPackage.routes";
import { publicRoutes } from "./modules/public/public.routes";

export function buildApp(): FastifyInstance {
  const app = Fastify({
    logger: {
      transport:
        env.NODE_ENV === "development"
          ? { target: "pino-pretty", options: { translateTime: "HH:MM:ss", ignore: "pid,hostname" } }
          : undefined,
      level: env.NODE_ENV === "development" ? "info" : "warn",
    },
  });

  app.register(cors, {
    origin: env.CORS_ORIGIN.split(",").map((o) => o.trim()),
    credentials: true,
  });
  app.register(sensible);
  app.register(prismaPlugin);
  app.register(authPlugin);

  app.get("/health", async () => ({ status: "ok" }));

  app.register(authRoutes, { prefix: "/api/auth" });
  app.register(businessRoutes, { prefix: "/api/business" });
  app.register(staffRoutes, { prefix: "/api/staff" });
  app.register(serviceRoutes, { prefix: "/api/services" });
  app.register(customerRoutes, { prefix: "/api/customers" });
  app.register(appointmentRoutes, { prefix: "/api/appointments" });
  app.register(packageRoutes, { prefix: "/api/packages" });
  app.register(customerPackageRoutes, { prefix: "/api/customer-packages" });
  app.register(publicRoutes, { prefix: "/api/public" });

  app.setErrorHandler((error: FastifyError | ZodError, request, reply) => {
    if (error instanceof ZodError) {
      return reply.status(400).send({
        error: "ValidationError",
        message: "Gönderilen veriler geçersiz.",
        issues: error.flatten().fieldErrors,
      });
    }

    if (error.validation) {
      return reply.status(400).send({
        error: "ValidationError",
        message: error.message,
      });
    }

    request.log.error(error);
    const statusCode = error.statusCode ?? 500;
    return reply.status(statusCode).send({
      error: error.name ?? "InternalServerError",
      message: statusCode === 500 ? "Beklenmeyen bir hata oluştu." : error.message,
    });
  });

  return app;
}
