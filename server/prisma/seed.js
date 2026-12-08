import bcrypt from "bcryptjs";
import { prisma } from "../src/db.js";
import { config } from "../src/config.js";
import { createDemoUsers, DEMO_USERS, DEMO_PASSWORD } from "../src/demo/demoData.js";
import { CATEGORIES, ARTICLES, MODEL_RUNS } from "./seedContent.js";

async function main() {
  // Plans
  await prisma.plan.upsert({
    where: { code: "FREE" },
    update: {},
    create: { code: "FREE", name: "Free", priceMinor: 0, currency: "USD", billingInterval: "MONTH",
      features: { items: ["Full education library", "Basic cycle and symptom journal", "Essential and urgent-care information, always free"] } },
  });
  await prisma.plan.upsert({
    where: { code: "PREMIUM" },
    update: {},
    create: { code: "PREMIUM", name: "Premium", priceMinor: 100, currency: "USD", billingInterval: "MONTH",
      features: {
        items: ["Ad-free convenience", "Enhanced journal export", "Optional reminders (planned)"],
        // Illustrative planning estimate only, not a live exchange conversion.
        localEstimate: { currency: "KES", amountMinor: 13000, note: "Illustrative estimate, not a live conversion" },
      } },
  });

  // Categories + draft articles
  const cats = {};
  for (const c of CATEGORIES) cats[c.slug] = await prisma.articleCategory.upsert({ where: { slug: c.slug }, update: {}, create: c });
  const publishDemo = String(process.env.SEED_PUBLISH_DEMO_ARTICLES || "false").toLowerCase() === "true";
  for (const a of ARTICLES) {
    const slug = a.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    await prisma.article.upsert({
      where: { slug },
      update: {},
      create: {
        slug, title: a.title, summary: a.summary, bodyMarkdown: a.body, categoryId: cats[a.category].id,
        sourceReferences: [],
        // DRAFT + UNREVIEWED by default. The optional demo flag publishes WITHOUT claiming review.
        status: publishDemo ? "PUBLISHED" : "DRAFT",
        publishedAt: publishDemo ? new Date() : null,
        reviewStatus: "UNREVIEWED",
      },
    });
  }

  // Model run metadata (research metrics supplied in the specification; no patient records)
  if ((await prisma.modelRun.count()) === 0) {
    await prisma.modelRun.createMany({
      data: MODEL_RUNS.map((m) => ({
        modelName: m.modelName, modelVersion: "spec-baseline-unverified",
        datasetName: "structured_endometriosis_data.csv", datasetVersion: "unverified",
        metrics: m.metrics,
        limitations: "Not clinically validated. Provenance, permissions and patient-level independence unconfirmed.",
      })),
    });
  }

  // Admin from environment only (never hard-coded)
  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;
  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    if (ADMIN_PASSWORD.length < 12) throw new Error("ADMIN_PASSWORD must be at least 12 characters");
    const email = ADMIN_EMAIL.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
    await prisma.user.upsert({
      where: { email },
      update: { passwordHash, role: "ADMIN", isActive: true },
      create: { email, passwordHash, role: "ADMIN", displayName: ADMIN_NAME || "Pocket Gyna Admin" },
    });
    console.log(`Admin account ready: ${email}`);
  } else {
    console.warn("ADMIN_EMAIL / ADMIN_PASSWORD not set: no admin account was created.");
  }

  await createDemoUsers(prisma);
  console.log(`Demo users: ${DEMO_USERS.map((u) => u.email).join(", ")} (password: ${config.demoMode ? DEMO_PASSWORD : "from DEMO_USER_PASSWORD"})`);
  console.log(publishDemo ? "Articles seeded as PUBLISHED but UNREVIEWED (demo only)." : "Articles seeded as DRAFT.");
}

main().then(() => prisma.$disconnect()).catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
