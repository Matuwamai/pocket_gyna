import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db.js";
import { validate } from "../../middleware/validate.js";
import { asyncHandler, ok } from "../../utils/http.js";
import { notFound } from "../../utils/errors.js";

export const router = Router();

export const presentArticle = (a, { withBody = false } = {}) => ({
  id: a.id,
  title: a.title,
  slug: a.slug,
  summary: a.summary,
  ...(withBody ? { bodyMarkdown: a.bodyMarkdown } : {}),
  sourceReferences: a.sourceReferences ?? [],
  reviewStatus: a.reviewStatus,
  reviewedBy: a.reviewedBy,
  reviewedAt: a.reviewedAt,
  publishedAt: a.publishedAt,
  category: a.category ? { id: a.category.id, name: a.category.name, slug: a.category.slug } : undefined,
});

router.get(
  "/categories",
  asyncHandler(async (_req, res) => {
    const cats = await prisma.articleCategory.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { articles: { where: { status: "PUBLISHED" } } } } },
    });
    ok(res, cats.map((c) => ({ id: c.id, name: c.name, slug: c.slug, description: c.description, articleCount: c._count.articles })));
  }),
);

const listQuery = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});

// The public API only ever returns PUBLISHED articles.
router.get(
  "/articles",
  validate({ query: listQuery }),
  asyncHandler(async (req, res) => {
    const { q, category, page, pageSize } = req.query;
    const where = {
      status: "PUBLISHED",
      ...(category && { category: { slug: category } }),
      ...(q && { OR: [{ title: { contains: q } }, { summary: { contains: q } }] }),
    };
    const [total, rows] = await Promise.all([
      prisma.article.count({ where }),
      prisma.article.findMany({
        where,
        orderBy: [{ publishedAt: "desc" }, { title: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { category: true },
      }),
    ]);
    ok(res, rows.map((a) => presentArticle(a)), 200, { page, pageSize, total });
  }),
);

router.get(
  "/articles/:slug",
  asyncHandler(async (req, res) => {
    const article = await prisma.article.findFirst({
      where: { slug: req.params.slug, status: "PUBLISHED" },
      include: { category: true },
    });
    if (!article) throw notFound("Article not found");
    const related = await prisma.article.findMany({
      where: { status: "PUBLISHED", categoryId: article.categoryId, NOT: { id: article.id } },
      orderBy: { publishedAt: "desc" },
      take: 3,
      include: { category: true },
    });
    ok(res, { article: presentArticle(article, { withBody: true }), related: related.map((a) => presentArticle(a)) });
  }),
);
