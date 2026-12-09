import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

// Always load server/.env, whatever directory the command is run from.
dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

const bool = (v, d) => (v === undefined || v === "" ? d : String(v).toLowerCase() === "true");
const env = process.env.NODE_ENV || "development";
const PLACEHOLDER_SECRET = "replace-with-long-random-secret";

export const config = {
  env,
  isProd: env === "production",
  isTest: env === "test",
  port: Number(process.env.PORT || 3000),
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  cookieSecure: bool(process.env.COOKIE_SECURE, false),
  cookieSameSite: process.env.COOKIE_SAME_SITE || "lax",
  aiServiceUrl: process.env.AI_SERVICE_URL || "http://localhost:8000",
  demoMode: bool(process.env.DEMO_MODE, true),
  allowPublicRegistration: bool(process.env.ALLOW_PUBLIC_REGISTRATION, false),
  sponsorPlaceholderEnabled: bool(process.env.SPONSOR_PLACEHOLDER_ENABLED, true),
  paymentMode: (process.env.PAYMENT_MODE || "mock").toLowerCase(),
  paystackSecretKey: process.env.PAYSTACK_SECRET_KEY || "",
  disableRateLimit: bool(process.env.DISABLE_RATE_LIMIT, false),
};

export const CONSENT_VERSION = "2026-12-v1";

export function assertConfig() {
  const problems = [];
  if (!config.databaseUrl) problems.push("DATABASE_URL is required");
  if (!config.jwtSecret) problems.push("JWT_SECRET is required");
  if (config.isProd) {
    if (config.jwtSecret === PLACEHOLDER_SECRET || (config.jwtSecret || "").length < 32)
      problems.push("JWT_SECRET must be a random string of at least 32 characters in production");
    if (!config.cookieSecure) problems.push("COOKIE_SECURE must be true in production (HTTPS)");
    if (config.clientOrigin === "*") problems.push("CLIENT_ORIGIN must be the exact frontend origin");
  }
  if (config.paymentMode === "paystack" && !config.paystackSecretKey)
    problems.push("PAYMENT_MODE=paystack requires PAYSTACK_SECRET_KEY");
  if (problems.length) throw new Error("Invalid configuration:\n - " + problems.join("\n - "));
}
