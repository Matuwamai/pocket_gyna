import jwt from "jsonwebtoken";
import { prisma } from "../db.js";
import { config } from "../config.js";
import { unauthorized } from "../utils/errors.js";
import { asyncHandler } from "../utils/http.js";

export const COOKIE_NAME = "pg_session";

export function cookieOptions() {
  return {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: config.cookieSameSite,
    path: "/",
  };
}

export function signSession(user) {
  return jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) throw unauthorized();
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    throw unauthorized("Session expired. Please sign in again.");
  }
  // Role and active status come from the database on every request, never from the token alone.
  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user || !user.isActive) throw unauthorized();
  req.user = user;
  next();
});
