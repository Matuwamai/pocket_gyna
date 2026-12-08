import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../../db.js";
import { authenticate, cookieOptions, COOKIE_NAME } from "../../middleware/authenticate.js";
import { validate } from "../../middleware/validate.js";
import { asyncHandler, ok } from "../../utils/http.js";
import { AppError, forbidden } from "../../utils/errors.js";
import { audit } from "../../utils/audit.js";
import { safeUser } from "../auth/auth.routes.js";

export const router = Router();
router.use(authenticate);

router.patch(
  "/me",
  validate({ body: z.object({ displayName: z.string().trim().min(2).max(60) }) }),
  asyncHandler(async (req, res) => {
    const user = await prisma.user.update({ where: { id: req.user.id }, data: { displayName: req.body.displayName } });
    ok(res, { user: safeUser(user) });
  }),
);

// Delete account and all owned data (journal, consent, subscriptions). Only minimal audit metadata remains.
router.delete(
  "/me",
  validate({ body: z.object({ password: z.string().min(1).max(200) }) }),
  asyncHandler(async (req, res) => {
    if (req.user.role !== "USER") throw forbidden("Admin accounts cannot be deleted here");
    if (!(await bcrypt.compare(req.body.password, req.user.passwordHash)))
      throw new AppError(401, "INVALID_CREDENTIALS", "Password is incorrect");
    await audit(req, { action: "ACCOUNT_DELETED", entityType: "User", entityId: req.user.id });
    await prisma.user.delete({ where: { id: req.user.id } });
    res.clearCookie(COOKIE_NAME, cookieOptions());
    ok(res, { deleted: true });
  }),
);
