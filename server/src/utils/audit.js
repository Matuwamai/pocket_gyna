import crypto from "node:crypto";
import { prisma } from "../db.js";
import { config } from "../config.js";

// Audit entries must never contain health notes, passwords, tokens or request bodies.
export async function audit(req, { action, entityType, entityId = null, metadata = null, actorUserId }) {
  const ip = req?.ip || "";
  const ipHash = ip ? crypto.createHash("sha256").update(ip + config.jwtSecret).digest("hex").slice(0, 32) : null;
  await prisma.auditLog.create({
    data: {
      actorUserId: actorUserId ?? req?.user?.id ?? null,
      action,
      entityType,
      entityId,
      metadata,
      ipHash,
    },
  });
}
