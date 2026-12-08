const BASE = (import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// Session lives in an HttpOnly cookie (not readable by JS). The custom header is a CSRF defence.
export async function api(path, { method = "GET", body, signal } = {}) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      credentials: "include",
      signal,
      headers: { "X-Requested-With": "pocket-gyna", ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "NETWORK", "Cannot reach the server. Check your connection and try again.");
  }
  let json = null;
  try { json = await res.json(); } catch { /* empty body */ }
  if (!res.ok || json?.success === false) {
    const e = json?.error || {};
    throw new ApiError(res.status, e.code || "ERROR", e.message || "Something went wrong", e.details);
  }
  return json; // { success, data, meta? }
}

export const get = (p) => api(p).then((r) => r.data);
export const getWithMeta = (p) => api(p);
export const post = (p, body) => api(p, { method: "POST", body: body ?? {} }).then((r) => r.data);
export const patch = (p, body) => api(p, { method: "PATCH", body }).then((r) => r.data);
export const put = (p, body) => api(p, { method: "PUT", body }).then((r) => r.data);
export const del = (p, body) => api(p, { method: "DELETE", body }).then((r) => r.data);

export function fieldErrors(error) {
  const map = {};
  for (const d of error?.details || []) if (d?.path) map[d.path] = d.message;
  return map;
}
