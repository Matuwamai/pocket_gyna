import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { prisma, makeUser, login, ensureBasics, client } from "./helpers.js";

const created = [];
const articleIds = [];
let category;
before(async () => { category = await ensureBasics(); });
after(async () => {
  await prisma.article.deleteMany({ where: { id: { in: articleIds } } });
  await prisma.user.deleteMany({ where: { id: { in: created } } });
  await prisma.$disconnect();
});
const mkAdmin = async () => { const r = await makeUser({ role: "ADMIN", tag: "admin" }); created.push(r.user.id); return login(r.email); };
const mkUser = async (o) => { const r = await makeUser(o); created.push(r.user.id); return r; };

const draft = () => ({
  title: "Test article " + Math.random().toString(36).slice(2, 8),
  summary: "A short summary for the test article.",
  bodyMarkdown: "## Heading\n\nSome educational body text for testing.",
  categoryId: category.id,
  sourceReferences: [],
});

test("article lifecycle: draft by default, publish needs reviewer metadata, unpublish hides it", async () => {
  const admin = await mkAdmin();
  const made = await admin.post("/api/admin/articles").send(draft());
  assert.equal(made.status, 201);
  assert.equal(made.body.data.status, "DRAFT");
  const { id, slug } = made.body.data;
  articleIds.push(id);

  // Not visible publicly while draft
  assert.equal((await client().get(`/api/education/articles/${slug}`)).status, 404);

  // Cannot publish without reviewer metadata
  const blocked = await admin.patch(`/api/admin/articles/${id}`).send({ publish: true });
  assert.equal(blocked.status, 422);
  assert.equal(blocked.body.error.code, "REVIEW_REQUIRED");
  assert.equal((await client().get(`/api/education/articles/${slug}`)).status, 404);

  // Publish with reviewer metadata
  const pub = await admin.patch(`/api/admin/articles/${id}`).send({
    reviewStatus: "REVIEWED", reviewedBy: "Test Reviewer", reviewedAt: new Date().toISOString(), publish: true,
  });
  assert.equal(pub.status, 200);
  assert.equal(pub.body.data.status, "PUBLISHED");
  const pubic = await client().get(`/api/education/articles/${slug}`);
  assert.equal(pubic.status, 200);
  assert.equal(pubic.body.data.article.reviewedBy, "Test Reviewer");
  const list = await client().get("/api/education/articles?q=Test article");
  assert.ok(list.body.data.some((a) => a.slug === slug));

  // Editing a live article returns it to draft and clears the review
  const edit = await admin.patch(`/api/admin/articles/${id}`).send({ summary: "Changed summary text, needs review again." });
  assert.equal(edit.body.data.status, "DRAFT");
  assert.equal(edit.body.data.reviewStatus, "UNREVIEWED");
  assert.equal((await client().get(`/api/education/articles/${slug}`)).status, 404);

  // Re-review and publish, then unpublish
  await admin.patch(`/api/admin/articles/${id}`).send({ reviewStatus: "REVIEWED", reviewedBy: "Test Reviewer", reviewedAt: new Date().toISOString(), publish: true });
  assert.equal((await client().get(`/api/education/articles/${slug}`)).status, 200);
  const un = await admin.patch(`/api/admin/articles/${id}`).send({ unpublish: true });
  assert.equal(un.body.data.status, "DRAFT");
  assert.equal((await client().get(`/api/education/articles/${slug}`)).status, 404);

  // Audit trail exists and never carries article text
  const logs = await prisma.auditLog.findMany({ where: { entityId: id } });
  assert.ok(logs.some((l) => l.action === "ARTICLE_PUBLISHED"));
  assert.ok(logs.every((l) => !JSON.stringify(l.metadata ?? {}).includes("educational body")));
});

test("overview returns aggregate counts only", async () => {
  const admin = await mkAdmin();
  const res = await admin.get("/api/admin/overview");
  assert.equal(res.status, 200);
  assert.deepEqual(Object.keys(res.body.data).sort(), ["demoSubscriptions", "demoUsers", "draftArticles", "journalEntries", "publishedArticles"]);
});

test("AI Lab: service outage returns a graceful 503 and the rest of the app keeps working", async () => {
  const admin = await mkAdmin();
  const res = await admin.get("/api/admin/ai-research/summary");
  assert.equal(res.status, 503);
  assert.equal(res.body.error.code, "AI_SERVICE_UNAVAILABLE");
  assert.equal((await client().get("/api/health")).status, 200);
  assert.equal((await client().get("/api/education/categories")).status, 200);
  const { email } = await mkUser();
  const u = await login(email);
  assert.equal((await u.post("/api/journal/entries").send({ entryDate: "2026-12-08" })).status, 201);
});

test("AI Lab: proxies the read-only report from the AI service", async () => {
  const report = { status: "EXPERIMENTAL", rows: 10000 };
  const srv = http.createServer((req, res) => {
    res.setHeader("content-type", "application/json");
    res.end(req.url === "/research/summary" ? JSON.stringify(report) : "{}");
  });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const { config } = await import("../src/config.js");
  const prev = config.aiServiceUrl;
  config.aiServiceUrl = `http://127.0.0.1:${srv.address().port}`;
  try {
    const admin = await mkAdmin();
    const res = await admin.get("/api/admin/ai-research/summary");
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data, report);
  } finally {
    config.aiServiceUrl = prev;
    srv.close();
  }
});

test("mock checkout creates a labelled demo subscription and never charges", async () => {
  const { user, email } = await mkUser();
  const c = await login(email);
  const res = await c.post("/api/subscriptions/mock-checkout");
  assert.equal(res.status, 201);
  assert.equal(res.body.data.subscription.isDemo, true);
  assert.match(res.body.data.notice, /No money was charged/);
  const payments = await prisma.payment.findMany({ where: { userId: user.id } });
  assert.equal(payments.length, 1);
  assert.equal(payments[0].amountMinor, 0);
  assert.equal(payments[0].provider, "MOCK");
  assert.equal((await c.post("/api/subscriptions/mock-checkout")).status, 409);
  assert.equal((await c.get("/api/subscriptions/me")).body.data.subscription.isDemo, true);
  assert.equal((await client().post("/api/subscriptions/mock-checkout")).status, 401);
});

test("demo reset needs confirmation, only touches synthetic users, and is audited", async () => {
  const admin = await mkAdmin();
  const real = await mkUser({ tag: "real" }); // isDemo = false
  const demo = await mkUser({ isDemo: true, tag: "demo" });
  const realLogin = await login(real.email);
  await realLogin.post("/api/journal/entries").send({ entryDate: "2026-12-08", notes: "private" });

  const noConfirm = await admin.post("/api/admin/demo/reset").send({ confirm: "yes" });
  assert.equal(noConfirm.status, 422);
  assert.equal(await prisma.user.count({ where: { id: demo.user.id } }), 1);

  const res = await admin.post("/api/admin/demo/reset").send({ confirm: "RESET DEMO DATA" });
  assert.equal(res.status, 200);
  assert.equal(await prisma.user.count({ where: { id: demo.user.id } }), 0, "synthetic user removed");
  assert.equal(await prisma.user.count({ where: { id: real.user.id } }), 1, "non-demo user untouched");
  assert.equal(await prisma.journalEntry.count({ where: { userId: real.user.id } }), 1, "non-demo journal untouched");
  assert.ok((await prisma.user.count({ where: { email: "demo.one@example.test" } })) === 1, "demo set recreated");
  assert.ok((await prisma.auditLog.count({ where: { action: "DEMO_RESET" } })) >= 1);
});

test("sponsor placeholder can be toggled off and is reflected publicly", async () => {
  const admin = await mkAdmin();
  assert.equal((await admin.patch("/api/admin/demo/sponsor").send({ enabled: false })).body.data.sponsorPlaceholderEnabled, false);
  assert.equal((await client().get("/api/settings/public")).body.data.sponsorPlaceholderEnabled, false);
  await admin.patch("/api/admin/demo/sponsor").send({ enabled: true });
  assert.equal((await client().get("/api/settings/public")).body.data.sponsorPlaceholderEnabled, true);
});

test("research consent is separate and can be withdrawn", async () => {
  const { email } = await mkUser();
  const c = await login(email);
  assert.equal((await c.put("/api/consent/research").send({ accepted: true })).body.data.research.active, true);
  assert.equal((await c.put("/api/consent/research").send({ accepted: false })).body.data.research.active, false);
});
