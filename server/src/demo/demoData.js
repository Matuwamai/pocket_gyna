import bcrypt from "bcryptjs";

export const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD || "DemoPass#2026";
export const DEMO_USERS = [
  { displayName: "Demo User One", email: "demo.one@example.test" },
  { displayName: "Demo User Two", email: "demo.two@example.test" },
];

const iso = (daysAgo) => new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10);
const d = (s) => new Date(`${s}T00:00:00.000Z`);

// Entirely fictional records for demonstrations. No real people or health data.
const ENTRIES = [
  { ago: 1, flowLevel: "MEDIUM", symptoms: ["CRAMPS", "FATIGUE"], painSeverity: 4, notes: "Synthetic demo entry." },
  { ago: 3, flowLevel: "HEAVY", symptoms: ["CRAMPS", "BACK_PAIN", "BLOATING"], painSeverity: 6, notes: null },
  { ago: 5, flowLevel: "LIGHT", symptoms: ["HEADACHE"], painSeverity: 2, notes: null },
  { ago: 9, flowLevel: "NONE", symptoms: ["NONE"], painSeverity: 0, notes: "Synthetic demo entry." },
  { ago: 22, flowLevel: "MEDIUM", symptoms: ["CRAMPS", "NAUSEA"], painSeverity: 5, notes: null },
  { ago: 27, flowLevel: "UNKNOWN", symptoms: ["FATIGUE", "OTHER"], painSeverity: 3, notes: null },
];

export async function createDemoUsers(prisma, { consentVersion = "2026-12-v1" } = {}) {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  for (const [i, u] of DEMO_USERS.entries()) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { isDemo: true, isActive: true },
      create: { ...u, passwordHash, role: "USER", isDemo: true },
    });
    await prisma.journalEntry.deleteMany({ where: { userId: user.id } });
    await prisma.journalEntry.createMany({
      data: ENTRIES.map((e) => ({
        userId: user.id,
        entryDate: d(iso(e.ago + i)),
        flowLevel: e.flowLevel,
        symptoms: e.symptoms,
        painSeverity: e.painSeverity,
        notes: e.notes,
      })),
    });
    const hasConsent = await prisma.consentRecord.findFirst({ where: { userId: user.id, consentType: "PRIVACY" } });
    if (!hasConsent)
      await prisma.consentRecord.create({ data: { userId: user.id, consentType: "PRIVACY", version: consentVersion, accepted: true } });
  }
}

// Removes ONLY synthetic (isDemo) users and everything they own, then recreates the demo set.
export async function resetDemoData(prisma) {
  const removed = await prisma.user.deleteMany({ where: { isDemo: true } });
  await createDemoUsers(prisma);
  return { removedUsers: removed.count, recreatedUsers: DEMO_USERS.length };
}
