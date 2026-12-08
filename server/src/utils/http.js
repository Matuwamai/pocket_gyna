export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const ok = (res, data, status = 200, meta) =>
  res.status(status).json({ success: true, data, ...(meta ? { meta } : {}) });

// "YYYY-MM-DD" <-> Date (UTC midnight) helpers for DATE columns.
export const toDateOnly = (s) => (s ? new Date(`${s}T00:00:00.000Z`) : null);
export const fromDateOnly = (d) => (d ? d.toISOString().slice(0, 10) : null);

export function slugify(text) {
  return String(text)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
