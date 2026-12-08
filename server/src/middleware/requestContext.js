import crypto from "node:crypto";
import { log } from "../utils/logger.js";

export function requestContext(req, res, next) {
  req.id = crypto.randomUUID();
  res.setHeader("X-Request-Id", req.id);
  const start = Date.now();
  res.on("finish", () => {
    // Path only: no query string, headers or body (may contain health notes or credentials).
    log("info", "request", { requestId: req.id, method: req.method, path: req.path, status: res.statusCode, ms: Date.now() - start });
  });
  next();
}

// CSRF defence for cookie sessions: mutating requests must carry a custom header
// that cross-site forms cannot set, in addition to SameSite cookies and exact-origin CORS.
export function csrfGuard(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  if (req.path === "/payments/paystack/webhook") return next(); // verified by signature instead
  if (req.get("x-requested-with") !== "pocket-gyna")
    return res.status(403).json({ success: false, error: { code: "CSRF_BLOCKED", message: "Missing request header" } });
  next();
}
