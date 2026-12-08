import { Router } from "express";
import crypto from "node:crypto";
import express from "express";
import { prisma } from "../../db.js";
import { config } from "../../config.js";
import { authenticate } from "../../middleware/authenticate.js";
import { asyncHandler, ok } from "../../utils/http.js";
import { AppError, conflict } from "../../utils/errors.js";
import { audit } from "../../utils/audit.js";

export const plansRouter = Router();
export const subscriptionsRouter = Router();
export const paymentsRouter = Router();

const presentPlan = (p) => ({
  id: p.id, code: p.code, name: p.name, priceMinor: p.priceMinor, currency: p.currency,
  billingInterval: p.billingInterval, features: p.features,
});

plansRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const plans = await prisma.plan.findMany({ where: { isActive: true }, orderBy: { priceMinor: "asc" } });
    ok(res, { plans: plans.map(presentPlan), paymentMode: config.paymentMode, isDemoCheckout: config.paymentMode === "mock" });
  }),
);

const presentSub = (s) => ({
  id: s.id, status: s.status, startAt: s.startAt, endAt: s.endAt, isDemo: s.isDemo, provider: s.provider,
  plan: s.plan ? presentPlan(s.plan) : undefined,
});

subscriptionsRouter.get(
  "/me",
  authenticate,
  asyncHandler(async (req, res) => {
    const sub = await prisma.subscription.findFirst({
      where: { userId: req.user.id, status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
      include: { plan: true },
    });
    ok(res, { subscription: sub ? presentSub(sub) : null });
  }),
);

// Mock checkout: creates a clearly-labelled DEMO subscription. It never charges money (amount 0).
subscriptionsRouter.post(
  "/mock-checkout",
  authenticate,
  asyncHandler(async (req, res) => {
    if (config.paymentMode !== "mock")
      throw new AppError(409, "MOCK_CHECKOUT_DISABLED", "Mock checkout is only available when PAYMENT_MODE=mock");
    const plan = await prisma.plan.findUnique({ where: { code: "PREMIUM" } });
    if (!plan || !plan.isActive) throw new AppError(404, "PLAN_NOT_FOUND", "Premium plan is not available");
    const existing = await prisma.subscription.findFirst({ where: { userId: req.user.id, status: "ACTIVE" } });
    if (existing) throw conflict("You already have an active demo subscription", "ALREADY_SUBSCRIBED");
    const sub = await prisma.$transaction(async (tx) => {
      const created = await tx.subscription.create({
        data: { userId: req.user.id, planId: plan.id, status: "ACTIVE", provider: "MOCK", isDemo: true,
          endAt: new Date(Date.now() + 30 * 24 * 3600 * 1000) },
        include: { plan: true },
      });
      await tx.payment.create({
        data: { userId: req.user.id, subscriptionId: created.id, amountMinor: 0, currency: plan.currency, provider: "MOCK", status: "SUCCEEDED" },
      });
      return created;
    });
    await audit(req, { action: "MOCK_SUBSCRIPTION_CREATED", entityType: "Subscription", entityId: sub.id });
    ok(res, { subscription: presentSub(sub), notice: "Demo subscription only. No money was charged." }, 201);
  }),
);

subscriptionsRouter.post(
  "/cancel",
  authenticate,
  asyncHandler(async (req, res) => {
    const result = await prisma.subscription.updateMany({
      where: { userId: req.user.id, status: "ACTIVE" },
      data: { status: "CANCELLED", endAt: new Date() },
    });
    ok(res, { cancelled: result.count });
  }),
);

// Paystack webhook (only active when PAYMENT_MODE=paystack with a secret key).
// Payment success is NEVER decided by a browser redirect: only a signed server event updates status.
paymentsRouter.post(
  "/paystack/webhook",
  express.raw({ type: "application/json", limit: "100kb" }),
  asyncHandler(async (req, res) => {
    if (config.paymentMode !== "paystack" || !config.paystackSecretKey) throw new AppError(404, "NOT_FOUND", "Not found");
    const raw = req.body;
    const expected = crypto.createHmac("sha512", config.paystackSecretKey).update(raw).digest("hex");
    const given = String(req.get("x-paystack-signature") || "");
    const a = Buffer.from(expected), b = Buffer.from(given);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw new AppError(401, "BAD_SIGNATURE", "Invalid signature");
    const event = JSON.parse(raw.toString("utf8"));
    const reference = event?.data?.reference;
    if (event?.event === "charge.success" && reference) {
      const hash = crypto.createHash("sha256").update(raw).digest("hex");
      await prisma.$transaction(async (tx) => {
        const payment = await tx.payment.findUnique({ where: { providerReference: reference } });
        if (!payment || payment.status === "SUCCEEDED") return;
        await tx.payment.update({ where: { id: payment.id }, data: { status: "SUCCEEDED", rawEventHash: hash } });
        if (payment.subscriptionId)
          await tx.subscription.update({ where: { id: payment.subscriptionId }, data: { status: "ACTIVE" } });
      });
    }
    res.status(200).json({ received: true });
  }),
);
