import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { config } from "./config.js";
import { requestContext, csrfGuard } from "./middleware/requestContext.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { router as authRouter } from "./modules/auth/auth.routes.js";
import { router as usersRouter } from "./modules/users/users.routes.js";
import { router as consentRouter } from "./modules/consent/consent.routes.js";
import { router as journalRouter } from "./modules/journal/journal.routes.js";
import { router as educationRouter } from "./modules/education/education.routes.js";
import { plansRouter, subscriptionsRouter, paymentsRouter } from "./modules/plans/plans.routes.js";
import { router as adminRouter } from "./modules/admin/admin.routes.js";
import { getPublicSettings } from "./utils/settings.js";
import { asyncHandler, ok } from "./utils/http.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(requestContext);
  app.use(helmet());
  // Exact frontend origin only (never "*" together with credentials).
  app.use(cors({ origin: config.clientOrigin, credentials: true }));

  // Webhook needs the raw body, so it is mounted before the JSON parser.
  app.use("/api/payments", paymentsRouter);

  app.use(express.json({ limit: "50kb" }));
  app.use(cookieParser());
  app.use("/api", csrfGuard);

  // Liveness only: no secrets, no stack traces.
  app.get("/api/health", (_req, res) => ok(res, { status: "ok" }));
  app.get("/api/settings/public", asyncHandler(async (_req, res) => ok(res, await getPublicSettings())));

  app.use("/api/auth", authRouter);
  app.use("/api/users", usersRouter);
  app.use("/api/consent", consentRouter);
  app.use("/api/journal", journalRouter);
  app.use("/api/education", educationRouter);
  app.use("/api/plans", plansRouter);
  app.use("/api/subscriptions", subscriptionsRouter);
  app.use("/api/admin", adminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
