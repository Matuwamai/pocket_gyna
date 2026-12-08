import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { config } from "./config.js";

function adapterFromUrl(urlString) {
  const u = new URL(urlString);
  return new PrismaMariaDb({
    host: u.hostname,
    port: Number(u.port || 3306),
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: u.pathname.replace(/^\//, ""),
    connectionLimit: 10,
    // Strip time zone drift: all timestamps are stored and read as UTC.
    timezone: "Z",
  });
}

export const prisma = new PrismaClient({ adapter: adapterFromUrl(config.databaseUrl) });
