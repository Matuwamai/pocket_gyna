import test, { after } from "node:test";
import assert from "node:assert/strict";
import { prisma, makeUser, login } from "./helpers.js";

const created = [];
after(async () => {
  await prisma.user.deleteMany({ where: { id: { in: created } } });
  await prisma.$disconnect();
});
const mk = async () => { const r = await makeUser(); created.push(r.user.id); return r; };
const entry = { entryDate: "2026-12-08", flowLevel: "MEDIUM", symptoms: ["CRAMPS", "FATIGUE"], painSeverity: 5, notes: null };

test("user can create, list, edit and delete their own entries", async () => {
  const { email } = await mk();
  const c = await login(email);
  const create = await c.post("/api/journal/entries").send(entry);
  assert.equal(create.status, 201);
  assert.equal(create.body.data.entryDate, "2026-12-08");
  const id = create.body.data.id;

  const list = await c.get("/api/journal/entries");
  assert.equal(list.body.data.length, 1);
  assert.equal(list.body.meta.total, 1);

  const patch = await c.patch(`/api/journal/entries/${id}`).send({ painSeverity: 7, symptoms: ["PELVIC_PAIN"] });
  assert.equal(patch.status, 200);
  assert.equal(patch.body.data.painSeverity, 7);
  assert.deepEqual(patch.body.data.symptoms, ["PELVIC_PAIN"]);

  assert.equal((await c.delete(`/api/journal/entries/${id}`)).status, 200);
  assert.equal((await c.get("/api/journal/entries")).body.data.length, 0);
});

test("fields are optional and validated on the server", async () => {
  const { email } = await mk();
  const c = await login(email);
  assert.equal((await c.post("/api/journal/entries").send({ entryDate: "2026-12-08" })).status, 201);
  for (const bad of [
    { ...entry, entryDate: "08-12-2026" },
    { ...entry, entryDate: "2026-02-31" },
    { ...entry, painSeverity: 11 },
    { ...entry, painSeverity: 2.5 },
    { ...entry, flowLevel: "TORRENT" },
    { ...entry, symptoms: ["NOT_A_SYMPTOM"] },
    { ...entry, symptoms: ["NONE", "CRAMPS"] },
    { ...entry, notes: "x".repeat(1001) },
  ]) {
    const res = await c.post("/api/journal/entries").send(bad);
    assert.equal(res.status, 422, JSON.stringify(bad));
    assert.equal(res.body.error.code, "VALIDATION_ERROR");
  }
});

test("User A cannot read, edit or delete User B's entry by changing an ID", async () => {
  const a = await mk();
  const b = await mk();
  const ca = await login(a.email);
  const cb = await login(b.email);
  const bEntry = (await cb.post("/api/journal/entries").send(entry)).body.data;

  assert.equal((await ca.get("/api/journal/entries")).body.data.length, 0);
  assert.equal((await ca.patch(`/api/journal/entries/${bEntry.id}`).send({ painSeverity: 0 })).status, 404);
  assert.equal((await ca.delete(`/api/journal/entries/${bEntry.id}`)).status, 404);

  const still = await prisma.journalEntry.findUnique({ where: { id: bEntry.id } });
  assert.ok(still);
  assert.equal(still.painSeverity, 5);
});

test("a userId supplied by the browser is ignored", async () => {
  const a = await mk();
  const b = await mk();
  const ca = await login(a.email);
  const res = await ca.post("/api/journal/entries").send({ ...entry, userId: b.user.id });
  assert.equal(res.status, 201);
  const row = await prisma.journalEntry.findUnique({ where: { id: res.body.data.id } });
  assert.equal(row.userId, a.user.id);
});

test("export returns only the caller's entries", async () => {
  const a = await mk();
  const b = await mk();
  const ca = await login(a.email);
  const cb = await login(b.email);
  await ca.post("/api/journal/entries").send(entry);
  await cb.post("/api/journal/entries").send(entry);
  await cb.post("/api/journal/entries").send({ ...entry, entryDate: "2026-12-07" });
  const res = await ca.get("/api/journal/export");
  assert.equal(res.body.data.entries.length, 1);
});

test("history filters by date range and symptom", async () => {
  const { email } = await mk();
  const c = await login(email);
  await c.post("/api/journal/entries").send({ entryDate: "2026-11-01", symptoms: ["HEADACHE"] });
  await c.post("/api/journal/entries").send({ entryDate: "2026-12-01", symptoms: ["CRAMPS"] });
  assert.equal((await c.get("/api/journal/entries?from=2026-12-01")).body.data.length, 1);
  assert.equal((await c.get("/api/journal/entries?symptom=HEADACHE")).body.data.length, 1);
  assert.equal((await c.get("/api/journal/entries?to=2026-10-01")).body.data.length, 0);
});
