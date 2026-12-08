import { AppError } from "../utils/errors.js";

export const validate =
  ({ body, query, params } = {}) =>
  (req, _res, next) => {
    for (const [key, schema] of [["body", body], ["query", query], ["params", params]]) {
      if (!schema) continue;
      const result = schema.safeParse(req[key]);
      if (!result.success) {
        const details = result.error.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
        return next(new AppError(422, "VALIDATION_ERROR", "Some fields need attention", details));
      }
      Object.defineProperty(req, key, { value: result.data, writable: true, configurable: true });
    }
    next();
  };
