import { AppError } from "../utils/errors.js";
import { log } from "../utils/logger.js";

export function notFoundHandler(_req, _res, next) {
  next(new AppError(404, "NOT_FOUND", "Route not found"));
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({
      success: false,
      error: { code: err.code, message: err.message, ...(err.details ? { details: err.details } : {}) },
    });
  }
  if (err?.type === "entity.parse.failed")
    return res.status(400).json({ success: false, error: { code: "BAD_JSON", message: "Invalid JSON body" } });
  if (err?.type === "entity.too.large")
    return res.status(413).json({ success: false, error: { code: "TOO_LARGE", message: "Request too large" } });
  // Never leak stack traces or payloads to clients, and never log request bodies.
  log("error", "unhandled_error", { requestId: req.id, name: err?.name, message: err?.message });
  res.status(500).json({ success: false, error: { code: "INTERNAL_ERROR", message: "Something went wrong" } });
}
