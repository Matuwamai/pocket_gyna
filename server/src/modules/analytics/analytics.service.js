import { prisma } from "../../db.js";

// Aggregate counts only. Never returns journal content.
export async function overviewCounts() {
  const [demoUsers, journalEntries, publishedArticles, draftArticles, demoSubscriptions] = await Promise.all([
    prisma.user.count({ where: { isDemo: true } }),
    prisma.journalEntry.count({ where: { user: { isDemo: true } } }),
    prisma.article.count({ where: { status: "PUBLISHED" } }),
    prisma.article.count({ where: { status: "DRAFT" } }),
    prisma.subscription.count({ where: { isDemo: true, status: "ACTIVE" } }),
  ]);
  return { demoUsers, journalEntries, publishedArticles, draftArticles, demoSubscriptions };
}
