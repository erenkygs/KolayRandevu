import { buildApp } from "./app";
import { env } from "./config/env";

const app = buildApp();

app
  .listen({ port: env.PORT, host: env.HOST })
  .then((address) => {
    app.log.info(`Ustam Randevu API çalışıyor: ${address}`);
  })
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
