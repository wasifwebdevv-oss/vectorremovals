import fs from "fs";
import os from "os";
import path from "path";
import { PrismaClient } from "@prisma/client";

function isWritableSqliteTarget(targetFile: string): boolean {
  try {
    const dir = path.dirname(targetFile);
    fs.mkdirSync(dir, { recursive: true });
    fs.accessSync(dir, fs.constants.W_OK);
    if (fs.existsSync(targetFile)) {
      fs.accessSync(targetFile, fs.constants.W_OK);
    }
    return true;
  } catch {
    return false;
  }
}

function resolveDatabaseUrl(): string {
  const rawUrl = process.env.DATABASE_URL || "file:./dev.db";
  if (!rawUrl.startsWith("file:")) {
    return rawUrl;
  }

  const rawPath = rawUrl.slice("file:".length);
  const resolved = path.isAbsolute(rawPath)
    ? rawPath
    : path.resolve(process.cwd(), "prisma", rawPath);

  const finalPath = isWritableSqliteTarget(resolved)
    ? resolved
    : path.join(os.tmpdir(), "vectoremovals.db");

  return `file:${finalPath.replace(/\\/g, "/")}`;
}

const resolvedDatabaseUrl = resolveDatabaseUrl();

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  dbReadyPromise: Promise<void> | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: {
      db: {
        url: resolvedDatabaseUrl,
      },
    },
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export function getDatabaseRuntimeMode(): "sqlite" | "external" {
  return resolvedDatabaseUrl.startsWith("file:") ? "sqlite" : "external";
}

const SQLITE_DDL_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS "QuoteLead" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "referenceCode" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "internalNotes" TEXT,
    "fullName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "moveDate" TEXT NOT NULL,
    "preferredTime" TEXT NOT NULL,
    "fromAddress" TEXT NOT NULL,
    "fromPostcode" TEXT NOT NULL,
    "fromFloor" TEXT NOT NULL,
    "fromLift" TEXT NOT NULL,
    "toAddress" TEXT NOT NULL,
    "toPostcode" TEXT NOT NULL,
    "toFloor" TEXT NOT NULL,
    "toLift" TEXT NOT NULL,
    "moveType" TEXT NOT NULL,
    "vanSize" TEXT NOT NULL,
    "helpers" TEXT NOT NULL,
    "largeItems" TEXT,
    "approxBoxes" INTEGER,
    "needsStorage" BOOLEAN NOT NULL DEFAULT false,
    "needsPacking" BOOLEAN NOT NULL DEFAULT false,
    "specialInstructions" TEXT,
    "estimatedMinGbp" INTEGER,
    "estimatedMaxGbp" INTEGER,
    "gclid" TEXT,
    "gbraid" TEXT,
    "wbraid" TEXT,
    "utmSource" TEXT,
    "utmMedium" TEXT,
    "utmCampaign" TEXT,
    "utmTerm" TEXT,
    "utmContent" TEXT,
    "landingPage" TEXT,
    "referrer" TEXT
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "QuoteLead_referenceCode_key" ON "QuoteLead"("referenceCode")`,
  `CREATE TABLE IF NOT EXISTS "CallbackLead" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "topic" TEXT NOT NULL,
    "message" TEXT,
    "gclid" TEXT,
    "gbraid" TEXT,
    "wbraid" TEXT,
    "utmSource" TEXT,
    "utmMedium" TEXT,
    "utmCampaign" TEXT,
    "landingPage" TEXT,
    "referrer" TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS "MarketingEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "eventName" TEXT NOT NULL,
    "pagePath" TEXT NOT NULL,
    "gclid" TEXT,
    "utmCampaign" TEXT,
    "metadataJson" TEXT
  )`,
];

export async function ensureDatabaseReady(): Promise<void> {
  if (!resolvedDatabaseUrl.startsWith("file:")) {
    return;
  }

  if (!globalForPrisma.dbReadyPromise) {
    globalForPrisma.dbReadyPromise = (async () => {
      for (const stmt of SQLITE_DDL_STATEMENTS) {
        await prisma.$executeRawUnsafe(stmt);
      }
    })().catch((err) => {
      globalForPrisma.dbReadyPromise = undefined;
      throw err;
    });
  }

  return globalForPrisma.dbReadyPromise;
}
