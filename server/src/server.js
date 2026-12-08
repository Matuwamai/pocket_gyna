import { config, assertConfig } from "./config.js";
import { log } from "./utils/logger.js";

assertConfig();
const { createApp } = await import("./app.js");
const { prisma } = await import("./db.js");

const app = createApp();
const server = app.listen(config.port, () => log("info", "listening", { port: config.port, env: config.env, demoMode: config.demoMode }));

const shutdown = async () => {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
