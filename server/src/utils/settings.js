import { prisma } from "../db.js";
import { config } from "../config.js";

export async function getSponsorEnabled() {
  const row = await prisma.appSetting.findUnique({ where: { key: "sponsorPlaceholderEnabled" } });
  return row ? row.value === true : config.sponsorPlaceholderEnabled;
}

export async function setSponsorEnabled(enabled) {
  await prisma.appSetting.upsert({
    where: { key: "sponsorPlaceholderEnabled" },
    update: { value: enabled },
    create: { key: "sponsorPlaceholderEnabled", value: enabled },
  });
}

export async function getPublicSettings() {
  return {
    demoMode: config.demoMode,
    sponsorPlaceholderEnabled: await getSponsorEnabled(),
    paymentMode: config.paymentMode,
    registrationEnabled: config.allowPublicRegistration,
  };
}
