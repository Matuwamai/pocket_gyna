// Test harness. Safety: refuses to run against any database whose name does not end in "_test".
process.env.NODE_ENV = "test";
process.env.JWT_SECRET ||= "test-secret-test-secret-test-secret-123";
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
process.env.PAYMENT_MODE = "mock";
process.env.DEMO_MODE = "true";
process.env.ALLOW_PUBLIC_REGISTRATION = "false";
process.env.AI_SERVICE_URL = process.env.AI_SERVICE_URL_TEST || "http://127.0.0.1:9"; // closed port by default

const dbName = new URL(process.env.DATABASE_URL || "mysql://x@localhost/none").pathname.replace("/", "");
if (!dbName.endsWith("_test")) {
  throw new Error(`Refusing to run tests against database "${dbName}". Use a database whose name ends in _test (set TEST_DATABASE_URL).`);
}

import request from "supertest";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";

export const { createApp } = await import("../src/app.js");
export const { prisma } = await import("../src/db.js");
export const app = createApp();
export const PASSWORD = "Test-Password-2026!";

export function client() {
  const agent = request.agent(app);
  agent.use((req) => req.set("X-Requested-With", "pocket-gyna"));
  return agent;
}

export async function makeUser({ role = "USER", isDemo = false, tag = "u" } = {}) {
  const email = `${tag}.${crypto.randomUUID().slice(0, 8)}@example.test`;
  const user = await prisma.user.create({
    data: { email, displayName: `Test ${tag}`, passwordHash: await bcrypt.hash(PASSWORD, 4), role, isDemo },
  });
  return { user, email };
}

export async function login(email, password = PASSWORD) {
  const c = client();
  const res = await c.post("/api/auth/login").send({ email, password });
  if (res.status !== 200) throw new Error("login failed in test: " + res.status);
  return c;
}

export async function ensureBasics() {
  await prisma.plan.upsert({ where: { code: "PREMIUM" }, update: {}, create: { code: "PREMIUM", name: "Premium", priceMinor: 100, currency: "USD", billingInterval: "MONTH", features: { items: [] } } });
  return prisma.articleCategory.upsert({ where: { slug: "test-cat" }, update: {}, create: { name: "Test", slug: "test-cat", description: "test" } });
}
