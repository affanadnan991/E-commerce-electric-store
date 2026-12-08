import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function cleanupExpiredRecords() {
  const now = new Date();
  const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

  const [deletedSessions, deletedCarts, deletedAnalytics] = await Promise.all([
    prisma.session.deleteMany({
      where: {
        OR: [{ expiresAt: { lt: now } }, { revokedAt: { not: null } }],
      },
    }),
    prisma.cart.deleteMany({
      where: { expiresAt: { lt: now } },
    }),
    prisma.analyticsEvent.deleteMany({
      where: { createdAt: { lt: ninetyDaysAgo } },
    }),
  ]);

  console.log(
    JSON.stringify({
      cleanedAt: now.toISOString(),
      deletedSessions: deletedSessions.count,
      deletedCarts: deletedCarts.count,
      deletedAnalytics: deletedAnalytics.count,
    })
  );
}

cleanupExpiredRecords()
  .catch((err) => {
    console.error("Cleanup error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
