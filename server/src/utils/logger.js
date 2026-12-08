import { config } from "../config.js";

// Structured JSON logs. Callers must pass only non-sensitive fields.
export function log(level, msg, fields = {}) {
  if (config.isTest) return;
  console.log(JSON.stringify({ t: new Date().toISOString(), level, msg, ...fields }));
}
