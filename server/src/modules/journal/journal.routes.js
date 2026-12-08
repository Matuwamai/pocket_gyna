import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db.js";
import { authenticate } from "../../middleware/authenticate.js";
import { validate } from "../../middleware/validate.js";
import { asyncHandler, ok, toDateOnly, fromDateOnly } from "../../utils/http.js";
import { notFound } from "../../utils/errors.js";
import { audit } from "../../utils/audit.js";

export const router = Router();
router.use(authenticate);

export const FLOW_LEVELS = ["NONE", "LIGHT", "MEDIUM", "HEAVY", "UNKNOWN"];
export const SYMPTOMS = [
  "CRAMPS", "PELVIC_PAIN", "BACK_PAIN", "FATIGUE", "HEADACHE", "BLOATING",
  "NAUSEA", "PAINFUL_BOWEL_MOVEMENT", "PAINFUL_URINATION", "OTHER", "NONE",
];

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the format YYYY-MM-DD")
  .refine((s) => !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s), "Not a real date");

const entryBase = z.object({
  entryDate: isoDate,
  cycleStartDate: isoDate.nullable().optional(),
  flowLevel: z.enum(FLOW_LEVELS).nullable().optional(),
  symptoms: z.array(z.enum(SYMPTOMS)).max(11).default([]),
  painSeverity: z.number().int().min(0).max(10).nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
});
const noneRule = (v) => !(v.symptoms?.includes("NONE") && v.symptoms.length > 1);
const noneMsg = { message: "“No symptoms” cannot be combined with other symptoms", path: ["symptoms"] };
const createSchema = entryBase.refine(noneRule, noneMsg);
const updateSchema = entryBase.partial().refine(noneRule, noneMsg);

const present = (e) => ({
  id: e.id,
  entryDate: fromDateOnly(e.entryDate),
  cycleStartDate: fromDateOnly(e.cycleStartDate),
  flowLevel: e.flowLevel,
  symptoms: e.symptoms,
  painSeverity: e.painSeverity,
  notes: e.notes,
  createdAt: e.createdAt,
  updatedAt: e.updatedAt,
});

const listQuery = z.object({
  from: isoDate.optional(),
  to: isoDate.optional(),
  symptom: z.enum(SYMPTOMS).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(30),
});

// userId is ALWAYS taken from the authenticated session, never from the request.
router.get(
  "/entries",
  validate({ query: listQuery }),
  asyncHandler(async (req, res) => {
    const { from, to, symptom, page, pageSize } = req.query;
    const where = { userId: req.user.id };
    if (from || to) where.entryDate = { ...(from && { gte: toDateOnly(from) }), ...(to && { lte: toDateOnly(to) }) };
    let rows = await prisma.journalEntry.findMany({
      where,
      orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }],
    });
    if (symptom) rows = rows.filter((r) => Array.isArray(r.symptoms) && r.symptoms.includes(symptom));
    const total = rows.length;
    const items = rows.slice((page - 1) * pageSize, page * pageSize).map(present);
    ok(res, items, 200, { page, pageSize, total });
  }),
);

router.get(
  "/export",
  asyncHandler(async (req, res) => {
    const rows = await prisma.journalEntry.findMany({ where: { userId: req.user.id }, orderBy: { entryDate: "asc" } });
    await audit(req, { action: "JOURNAL_EXPORT", entityType: "JournalEntry", metadata: { count: rows.length } });
    ok(res, { exportedAt: new Date().toISOString(), entries: rows.map(present) });
  }),
);

router.post(
  "/entries",
  validate({ body: createSchema }),
  asyncHandler(async (req, res) => {
    const b = req.body;
    const entry = await prisma.journalEntry.create({
      data: {
        userId: req.user.id,
        entryDate: toDateOnly(b.entryDate),
        cycleStartDate: toDateOnly(b.cycleStartDate),
        flowLevel: b.flowLevel ?? null,
        symptoms: b.symptoms,
        painSeverity: b.painSeverity ?? null,
        notes: b.notes || null,
      },
    });
    ok(res, present(entry), 201);
  }),
);

async function findOwned(req) {
  // Not-found (not forbidden) for other people's entries, so IDs cannot be probed.
  const entry = await prisma.journalEntry.findFirst({ where: { id: req.params.id, userId: req.user.id } });
  if (!entry) throw notFound("Journal entry not found");
  return entry;
}

router.patch(
  "/entries/:id",
  validate({ body: updateSchema }),
  asyncHandler(async (req, res) => {
    await findOwned(req);
    const b = req.body;
    const data = {};
    if (b.entryDate !== undefined) data.entryDate = toDateOnly(b.entryDate);
    if (b.cycleStartDate !== undefined) data.cycleStartDate = toDateOnly(b.cycleStartDate);
    if (b.flowLevel !== undefined) data.flowLevel = b.flowLevel;
    if (b.symptoms !== undefined) data.symptoms = b.symptoms;
    if (b.painSeverity !== undefined) data.painSeverity = b.painSeverity;
    if (b.notes !== undefined) data.notes = b.notes || null;
    const updated = await prisma.journalEntry.update({ where: { id: req.params.id }, data });
    ok(res, present(updated));
  }),
);

router.delete(
  "/entries/:id",
  asyncHandler(async (req, res) => {
    await findOwned(req);
    await prisma.journalEntry.delete({ where: { id: req.params.id } });
    ok(res, { deleted: true });
  }),
);
