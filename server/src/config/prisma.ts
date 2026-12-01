import { PrismaClient } from "@prisma/client";

declare global {
  var prisma: PrismaClient | undefined;
}

const isProduction =
  process.env.NODE_ENV === "production";

const prisma =
  global.prisma ||
  new PrismaClient({
    log: isProduction
      ? ["error", "warn"]
      : ["query", "error", "warn"],
  });

if (!isProduction) {
  global.prisma = prisma;
}

export default prisma;
