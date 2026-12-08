import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db.js";
import { config } from "../../config.js";
import { authenticate } from "../../middleware/authenticate.js";
import { requireAdmin } from "../../middleware/authorize.js";
import { validate } from "../../middleware/validate.js";
import { asyncHandler, ok, slugify } from "../../utils/http.js";
import { AppError, forbidden, notFound } from "../../utils/errors.js";
import { audit } from "../../utils/audit.js";
import { getPublicSettings, setSponsorEnabled } from "../../utils/settings.js";
import { overviewCounts } from "../analytics/analytics.service.js";
import { fetchResearchSummary } from "../aiResearch/aiResearch.service.js";
import { presentArticle } from "../education/education.routes.js";
import { resetDemoData } from "../../demo/demoData.js";

export const router = Router();
// Role is enforced server-side on EVERY admin endpoint.
router.use(authenticate, requireAdmin);

router.get("/overview", asyncHandler(async (_req, res) => ok(res, await overviewCounts())));

router.get(
  "/ai-research/summary",
  asyncHandler(async (_req, res) => ok(res, await fetchResearchSummary())),
);

// ---- Articles ----
const references = z.array(z.object({ title: z.string().trim().min(1).max(300), url: z.string().trim().url().max(500).optional() })).max(20);
const articleBody = z.object({
  title: z.string().trim().min(3).max(190),
  summary: z.string().trim().min(10).max(1000),
  bodyMarkdown: z.string().trim().min(20).max(50000),
  categoryId: z.string().min(1),
  sourceReferences: references.default([]),
});
const articlePatch = articleBody.partial().extend({
  reviewStatus: z.enum(["UNREVIEWED", "IN_REVIEW", "REVIEWED"]).optional(),
  reviewedBy: z.string().trim().min(2).max(150).nullable().optional(),
  reviewedAt: z.string().datetime().nullable().optional(),
  publish: z.boolean().optional(),
  unpublish: z.boolean().optional(),
});

const adminArticle = (a) => ({ ...presentArticle(a, { withBody: true }), status: a.status, categoryId: a.categoryId, updatedAt: a.updatedAt });

router.get(
  "/articles",
  asyncHandler(async (_req, res) => {
    const rows = await prisma.article.findMany({ orderBy: { updatedAt: "desc" }, include: { category: true } });
    ok(res, rows.map(adminArticle));
  }),
);

async function uniqueSlug(title) {
  const base = slugify(title) || "article";
  let slug = base, n = 2;
  while (await prisma.article.findUnique({ where: { slug } })) slug = `${base}-${n++}`;
  return slug;
}

router.post(
  "/articles",
  validate({ body: articleBody }),
  asyncHandler(async (req, res) => {
    const b = req.body;
    if (!(await prisma.articleCategory.findUnique({ where: { id: b.categoryId } })))
      throw new AppError(422, "VALIDATION_ERROR", "Unknown category", [{ path: "categoryId", message: "Unknown category" }]);
    // Always created as an unreviewed DRAFT.
    const article = await prisma.article.create({
      data: { ...b, slug: await uniqueSlug(b.title), authorId: req.user.id, status: "DRAFT", reviewStatus: "UNREVIEWED" },
      include: { category: true },
    });
    await audit(req, { action: "ARTICLE_CREATED", entityType: "Article", entityId: article.id });
    ok(res, adminArticle(article), 201);
  }),
);

router.patch(
  "/articles/:id",
  validate({ body: articlePatch }),
  asyncHandler(async (req, res) => {
    const current = await prisma.article.findUnique({ where: { id: req.params.id } });
    if (!current) throw notFound("Article not found");
    const { publish, unpublish, reviewedAt, ...fields } = req.body;
    if (publish && unpublish) throw new AppError(422, "VALIDATION_ERROR", "Choose publish or unpublish, not both");
    const data = { ...fields };
    if (reviewedAt !== undefined) data.reviewedAt = reviewedAt ? new Date(reviewedAt) : null;
    const contentChanged = ["title", "summary", "bodyMarkdown", "sourceReferences", "categoryId"].some((k) => fields[k] !== undefined);

    // Editing a live article sends it back to draft: changed content needs a fresh review.
    if (current.status === "PUBLISHED" && contentChanged && !publish) {
      Object.assign(data, { status: "DRAFT", publishedAt: null, reviewStatus: "UNREVIEWED", reviewedBy: null, reviewedAt: null });
    }
    if (unpublish) Object.assign(data, { status: "DRAFT", publishedAt: null });

    const next = { ...current, ...data };
    if (publish) {
      // Publishing requires reviewer metadata.
      const missing = [];
      if (next.reviewStatus !== "REVIEWED") missing.push("reviewStatus must be REVIEWED");
      if (!next.reviewedBy) missing.push("reviewedBy");
      if (!next.reviewedAt) missing.push("reviewedAt");
      if (missing.length)
        throw new AppError(422, "REVIEW_REQUIRED", "Reviewer details are required before publishing", missing.map((m) => ({ path: "review", message: m })));
      Object.assign(data, { status: "PUBLISHED", publishedAt: current.publishedAt ?? new Date() });
    }
    const article = await prisma.article.update({ where: { id: current.id }, data, include: { category: true } });
    const action = publish ? "ARTICLE_PUBLISHED" : unpublish ? "ARTICLE_UNPUBLISHED" : "ARTICLE_UPDATED";
    await audit(req, { action, entityType: "Article", entityId: article.id });
    ok(res, adminArticle(article));
  }),
);

// ---- Demo controls ----
router.get(
  "/demo/status",
  asyncHandler(async (_req, res) => {
    ok(res, { ...(await getPublicSettings()), demoUsers: await prisma.user.count({ where: { isDemo: true } }) });
  }),
);

router.patch(
  "/demo/sponsor",
  validate({ body: z.object({ enabled: z.boolean() }) }),
  asyncHandler(async (req, res) => {
    await setSponsorEnabled(req.body.enabled);
    await audit(req, { action: "SPONSOR_TOGGLED", entityType: "AppSetting", entityId: "sponsorPlaceholderEnabled", metadata: { enabled: req.body.enabled } });
    ok(res, await getPublicSettings());
  }),
);

export const RESET_PHRASE = "RESET DEMO DATA";
router.post(
  "/demo/reset",
  validate({ body: z.object({ confirm: z.string() }) }),
  asyncHandler(async (req, res) => {
    if (!config.demoMode) throw forbidden("Demo reset is only available when DEMO_MODE=true", "DEMO_MODE_OFF");
    if (req.body.confirm !== RESET_PHRASE)
      throw new AppError(422, "CONFIRMATION_REQUIRED", `Type "${RESET_PHRASE}" to confirm`);
    const result = await resetDemoData(prisma);
    await audit(req, { action: "DEMO_RESET", entityType: "DemoData", metadata: result });
    ok(res, result);
  }),
);

// ---- Audit log (never contains journal text) ----
router.get(
  "/audit-logs",
  asyncHandler(async (_req, res) => {
    const rows = await prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { actor: { select: { displayName: true } } } });
    ok(res, rows.map((r) => ({ id: r.id, action: r.action, entityType: r.entityType, entityId: r.entityId, actor: r.actor?.displayName ?? null, createdAt: r.createdAt })));
  }),
);

