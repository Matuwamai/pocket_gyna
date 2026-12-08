import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db.js";
import { CONSENT_VERSION } from "../../config.js";
import { authenticate } from "../../middleware/authenticate.js";
import { validate } from "../../middleware/validate.js";
import { asyncHandler, ok } from "../../utils/http.js";

export const router = Router();
router.use(authenticate);

async function currentConsents(userId) {
  const rows = await prisma.consentRecord.findMany({ where: { userId }, orderBy: { acceptedAt: "desc" } });
  const latest = (type) => rows.find((r) => r.consentType === type);
  const active = (r) => Boolean(r && r.accepted && !r.withdrawnAt);
  return {
    version: CONSENT_VERSION,
    privacy: { active: active(latest("PRIVACY")), acceptedAt: latest("PRIVACY")?.acceptedAt ?? null },
    research: { active: active(latest("RESEARCH")), acceptedAt: latest("RESEARCH")?.acceptedAt ?? null },
  };
}

router.get("/", asyncHandler(async (req, res) => ok(res, await currentConsents(req.user.id))));

// Research consent is separate and optional. Journal entries are never reused for model training.
router.put(
  "/research",
  validate({ body: z.object({ accepted: z.boolean() }) }),
  asyncHandler(async (req, res) => {
    const userId = req.user.id;
    if (req.body.accepted) {
      const existing = await prisma.consentRecord.findFirst({ where: { userId, consentType: "RESEARCH", accepted: true, withdrawnAt: null } });
      if (!existing)
        await prisma.consentRecord.create({ data: { userId, consentType: "RESEARCH", version: CONSENT_VERSION, accepted: true } });
    } else {
      await prisma.consentRecord.updateMany({
        where: { userId, consentType: "RESEARCH", withdrawnAt: null },
        data: { withdrawnAt: new Date() },
      });
    }
    ok(res, await currentConsents(userId));
  }),
);
