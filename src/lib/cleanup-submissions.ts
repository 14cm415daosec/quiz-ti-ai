import { connection } from "next/server";
import { prisma } from "@/lib/prisma";

const ONE_MONTH_MS = 30 * 24 * 60 * 60 * 1000;

export async function cleanupExpiredSubmissions() {
  await connection();

  const cutoffDate = new Date(Date.now() - ONE_MONTH_MS);

  await prisma.submission.deleteMany({
    where: {
      submittedAt: {
        lt: cutoffDate,
      },
    },
  });
}