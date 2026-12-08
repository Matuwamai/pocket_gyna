import { Router } from "express";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../../db.js";
import { config, CONSENT_VERSION } from "../../config.js";
import { authenticate, signSession, cookieOptions, COOKIE_NAME } from "../../middleware/authenticate.js";
import { validate } from "../../middleware/validate.js";
import { asyncHandler, ok } from "../../utils/http.js";
import { AppError, conflict, forbidden } from "../../utils/errors.js";

export const router = Router();

export const safeUser = (u) => ({
  id: u.id,
  displayName: u.displayName,
  email: u.email,
  role: u.role,
  isDemo: u.isDemo,
  createdAt: u.createdAt,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => config.disableRateLimit || config.isTest,
  handler: (_req, res) =>
    res.status(429).json({ success: false, error: { code: "RATE_LIMITED", message: "Too many attempts. Please wait and try again." } }),
});

// A fixed hash so unknown emails take the same time as wrong passwords.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);
const GENERIC_LOGIN_ERROR = "Email or password is incorrect";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(190),
  password: z.string().min(1).max(200),
});

router.post(
  "/login",
  authLimiter,
  validate({ body: loginSchema }),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    const valid = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
    if (!user || !user.isActive || !valid) throw new AppError(401, "INVALID_CREDENTIALS", GENERIC_LOGIN_ERROR);
    res.cookie(COOKIE_NAME, signSession(user), cookieOptions());
    ok(res, { user: safeUser(user) });
  }),
);

router.post("/logout", authenticate, (_req, res) => {
  res.clearCookie(COOKIE_NAME, cookieOptions());
  ok(res, { loggedOut: true });
});

router.get("/me", authenticate, (req, res) => ok(res, { user: safeUser(req.user) }));

const registerSchema = z.object({
  displayName: z.string().trim().min(2).max(60),
  email: z.string().trim().toLowerCase().email().max(190),
  password: z.string().min(10, "Use at least 10 characters").max(200),
  confirmAdult: z.boolean(),
  privacyConsent: z.literal(true, { errorMap: () => ({ message: "Privacy acknowledgement is required" }) }),
  researchConsent: z.boolean().optional().default(false),
});

router.post(
  "/register",
  authLimiter,
  validate({ body: registerSchema }),
  asyncHandler(async (req, res) => {
    // Disabled by default: no visitor health data is collected in the expo.
    if (!config.allowPublicRegistration)
      throw forbidden("Public registration is not available in this demonstration.", "REGISTRATION_DISABLED");
    const { displayName, email, password, confirmAdult, researchConsent } = req.body;
    if (!confirmAdult)
      throw forbidden(
        "Accounts for people under 18 need a guardian-consent workflow that is not available yet.",
        "GUARDIAN_CONSENT_REQUIRED",
      );
    if (await prisma.user.findUnique({ where: { email } })) throw conflict("That email is already registered", "EMAIL_TAKEN");
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({ data: { displayName, email, passwordHash, role: "USER" } });
      await tx.consentRecord.create({ data: { userId: created.id, consentType: "PRIVACY", version: CONSENT_VERSION, accepted: true } });
      if (researchConsent)
        await tx.consentRecord.create({ data: { userId: created.id, consentType: "RESEARCH", version: CONSENT_VERSION, accepted: true } });
      return created;
    });
    res.cookie(COOKIE_NAME, signSession(user), cookieOptions());
    ok(res, { user: safeUser(user) }, 201);
  }),
);
