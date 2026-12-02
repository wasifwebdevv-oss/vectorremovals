import { PrismaClient } from "@prisma/client";

function getNormalizedDatabaseUrl(): { url: string; hadWrappingQuotes: boolean } {
  const raw = (process.env.DATABASE_URL || "").trim();
  const hasDouble = raw.startsWith('"') && raw.endsWith('"') && raw.length >= 2;
  const hasSingle = raw.startsWith("'") && raw.endsWith("'") && raw.length >= 2;
  const hadWrappingQuotes = hasDouble || hasSingle;
  const url = hadWrappingQuotes ? raw.slice(1, -1).trim() : raw;
  return { url, hadWrappingQuotes };
}

const { url: normalizedDatabaseUrl, hadWrappingQuotes } =
  getNormalizedDatabaseUrl();

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  dbReadyPromise: Promise<void> | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(normalizedDatabaseUrl
      ? { datasources: { db: { url: normalizedDatabaseUrl } } }
      : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export function getDatabaseRuntimeMode(): "mysql" {
  return "mysql";
}

export function getSafeDatabaseDiagnostics() {
  if (!normalizedDatabaseUrl) {
    return {
      hasDatabaseUrl: false,
      hadWrappingQuotes,
      urlValid: false,
      protocol: null,
      host: null,
      port: null,
      hasDatabaseName: false,
    };
  }

  try {
    const parsed = new URL(normalizedDatabaseUrl);
    return {
      hasDatabaseUrl: true,
      hadWrappingQuotes,
      urlValid: true,
      protocol: parsed.protocol.replace(":", ""),
      host: parsed.hostname || null,
      port: parsed.port || "3306",
      hasDatabaseName: Boolean(parsed.pathname && parsed.pathname !== "/"),
    };
  } catch {
    return {
      hasDatabaseUrl: true,
      hadWrappingQuotes,
      urlValid: false,
      protocol: normalizedDatabaseUrl.split(":")[0] || null,
      host: null,
      port: null,
      hasDatabaseName: false,
    };
  }
}

const MYSQL_DDL_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS \`QuoteLead\` (
    \`id\` VARCHAR(191) NOT NULL,
    \`referenceCode\` VARCHAR(191) NOT NULL,
    \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    \`updatedAt\` DATETIME(3) NOT NULL,
    \`status\` VARCHAR(191) NOT NULL DEFAULT 'NEW',
    \`internalNotes\` TEXT NULL,
    \`fullName\` VARCHAR(191) NOT NULL,
    \`phone\` VARCHAR(191) NOT NULL,
    \`email\` VARCHAR(191) NOT NULL,
    \`moveDate\` VARCHAR(191) NOT NULL,
    \`preferredTime\` VARCHAR(191) NOT NULL,
    \`fromAddress\` TEXT NOT NULL,
    \`fromPostcode\` VARCHAR(191) NOT NULL,
    \`fromFloor\` VARCHAR(191) NOT NULL,
    \`fromLift\` VARCHAR(191) NOT NULL,
    \`toAddress\` TEXT NOT NULL,
    \`toPostcode\` VARCHAR(191) NOT NULL,
    \`toFloor\` VARCHAR(191) NOT NULL,
    \`toLift\` VARCHAR(191) NOT NULL,
    \`moveType\` VARCHAR(191) NOT NULL,
    \`vanSize\` VARCHAR(191) NOT NULL,
    \`helpers\` VARCHAR(191) NOT NULL,
    \`largeItems\` TEXT NULL,
    \`approxBoxes\` INTEGER NULL,
    \`needsStorage\` BOOLEAN NOT NULL DEFAULT false,
    \`needsPacking\` BOOLEAN NOT NULL DEFAULT false,
    \`specialInstructions\` TEXT NULL,
    \`estimatedMinGbp\` INTEGER NULL,
    \`estimatedMaxGbp\` INTEGER NULL,
    \`gclid\` VARCHAR(191) NULL,
    \`gbraid\` VARCHAR(191) NULL,
    \`wbraid\` VARCHAR(191) NULL,
    \`utmSource\` VARCHAR(191) NULL,
    \`utmMedium\` VARCHAR(191) NULL,
    \`utmCampaign\` VARCHAR(191) NULL,
    \`utmTerm\` VARCHAR(191) NULL,
    \`utmContent\` VARCHAR(191) NULL,
    \`landingPage\` TEXT NULL,
    \`referrer\` TEXT NULL,

    UNIQUE INDEX \`QuoteLead_referenceCode_key\`(\`referenceCode\`),
    PRIMARY KEY (\`id\`)
  ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`CallbackLead\` (
    \`id\` VARCHAR(191) NOT NULL,
    \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    \`status\` VARCHAR(191) NOT NULL DEFAULT 'NEW',
    \`name\` VARCHAR(191) NOT NULL,
    \`phone\` VARCHAR(191) NOT NULL,
    \`email\` VARCHAR(191) NULL,
    \`topic\` VARCHAR(191) NOT NULL,
    \`message\` TEXT NULL,
    \`gclid\` VARCHAR(191) NULL,
    \`gbraid\` VARCHAR(191) NULL,
    \`wbraid\` VARCHAR(191) NULL,
    \`utmSource\` VARCHAR(191) NULL,
    \`utmMedium\` VARCHAR(191) NULL,
    \`utmCampaign\` VARCHAR(191) NULL,
    \`landingPage\` TEXT NULL,
    \`referrer\` TEXT NULL,

    PRIMARY KEY (\`id\`)
  ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`MarketingEvent\` (
    \`id\` VARCHAR(191) NOT NULL,
    \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    \`eventName\` VARCHAR(191) NOT NULL,
    \`pagePath\` TEXT NOT NULL,
    \`gclid\` VARCHAR(191) NULL,
    \`utmCampaign\` VARCHAR(191) NULL,
    \`metadataJson\` TEXT NULL,

    PRIMARY KEY (\`id\`)
  ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
];

export async function ensureDatabaseReady(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    return;
  }

  if (!globalForPrisma.dbReadyPromise) {
    globalForPrisma.dbReadyPromise = (async () => {
      for (const stmt of MYSQL_DDL_STATEMENTS) {
        await prisma.$executeRawUnsafe(stmt);
      }
    })().catch((err) => {
      globalForPrisma.dbReadyPromise = undefined;
      throw err;
    });
  }

  return globalForPrisma.dbReadyPromise;
}
