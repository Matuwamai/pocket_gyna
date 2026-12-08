import test, { after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { client, prisma, makeUser, login, app, PASSWORD } from "./helpers.js";

const created = [];
after(async () => {
  await prisma.user.deleteMany({ where: { id: { in: created } } });
  await prisma.$disconnect();
});
const mk = async (o) => { const r = await makeUser(o); created.push(r.user.id); return r; };

test("health endpoint is public and leaks nothing", async () => {
  const res = await client().get("/api/health");
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { success: true, data: { status: "ok" } });
});

test("no public prediction or diagnosis endpoint exists", async () => {
  for (const path of ["/api/predict", "/api/diagnose", "/api/admin/predict", "/api/ai/predict"]) {
    const res = await client().post(path).send({});
    assert.ok([401, 403, 404].includes(res.status), `${path} -> ${res.status}`);
    assert.notEqual(res.status, 200);
  }
});

test("guests cannot reach private or admin APIs", async () => {
  const c = client();
  for (const path of ["/api/journal/entries", "/api/auth/me", "/api/subscriptions/me", "/api/admin/overview", "/api/admin/ai-research/summary"]) {
    assert.equal((await c.get(path)).status, 401, path);
  }
});

test("login: generic error for unknown email and wrong password; sets HttpOnly cookie on success", async () => {
  const { email } = await mk();
  const wrong = await client().post("/api/auth/login").send({ email, password: "nope-nope-nope" });
  const unknown = await client().post("/api/auth/login").send({ email: "nobody@example.test", password: "nope-nope-nope" });
  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.equal(wrong.body.error.message, unknown.body.error.message);
  const ok = await client().post("/api/auth/login").send({ email, password: PASSWORD });
  assert.equal(ok.status, 200);
  assert.match(ok.headers["set-cookie"][0], /HttpOnly/i);
  assert.equal(ok.body.data.user.passwordHash, undefined);
});

test("mutating requests without the CSRF header are blocked", async () => {
  const { email } = await mk();
  const res = await request(app).post("/api/auth/login").send({ email, password: PASSWORD });
  assert.equal(res.status, 403);
  assert.equal(res.body.error.code, "CSRF_BLOCKED");
});

test("logout clears the session", async () => {
  const { email } = await mk();
  const c = await login(email);
  assert.equal((await c.get("/api/auth/me")).status, 200);
  assert.equal((await c.post("/api/auth/logout")).status, 200);
  assert.equal((await c.get("/api/auth/me")).status, 401);
});

test("public registration is disabled by default", async () => {
  const res = await client().post("/api/auth/register").send({
    displayName: "Someone", email: "new@example.test", password: "Long-Enough-Pass-1", confirmAdult: true, privacyConsent: true,
  });
  assert.equal(res.status, 403);
  assert.equal(res.body.error.code, "REGISTRATION_DISABLED");
});

test("a USER cannot access any admin API", async () => {
  const { email } = await mk();
  const c = await login(email);
  for (const [m, path] of [["get", "/api/admin/overview"], ["get", "/api/admin/articles"], ["get", "/api/admin/demo/status"], ["get", "/api/admin/ai-research/summary"], ["get", "/api/admin/audit-logs"]]) {
    assert.equal((await c[m](path)).status, 403, path);
  }
  assert.equal((await c.post("/api/admin/demo/reset").send({ confirm: "RESET DEMO DATA" })).status, 403);
});

test("deactivated users cannot use an existing session", async () => {
  const { user, email } = await mk();
  const c = await login(email);
  await prisma.user.update({ where: { id: user.id }, data: { isActive: false } });
  assert.equal((await c.get("/api/auth/me")).status, 401);
});

test("account deletion requires the password and removes owned data", async () => {
  const { user, email } = await mk();
  const c = await login(email);
  await c.post("/api/journal/entries").send({ entryDate: "2026-12-01", symptoms: ["CRAMPS"] });
  assert.equal((await c.delete("/api/users/me").send({ password: "wrong-password" })).status, 401);
  assert.equal((await c.delete("/api/users/me").send({ password: PASSWORD })).status, 200);
  assert.equal(await prisma.user.count({ where: { id: user.id } }), 0);
  assert.equal(await prisma.journalEntry.count({ where: { userId: user.id } }), 0);
});
