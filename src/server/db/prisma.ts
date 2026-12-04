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
    \`distanceMiles\` DOUBLE NULL,
    \`pickupLongCarry\` BOOLEAN NOT NULL DEFAULT false,
    \`dropoffLongCarry\` BOOLEAN NOT NULL DEFAULT false,
    \`dismantleCount\` INTEGER NOT NULL DEFAULT 0,
    \`hasSpecialtyItems\` BOOLEAN NOT NULL DEFAULT false,
    \`isCustomQuote\` BOOLEAN NOT NULL DEFAULT false,
    \`circuitBreakerReasons\` TEXT NULL,
    \`peakMultiplier\` DOUBLE NULL,
    \`peakReason\` VARCHAR(191) NULL,
    \`totalQuoteGbp\` DOUBLE NULL,
    \`depositDueGbp\` DOUBLE NULL,
    \`paymentStatus\` VARCHAR(191) NOT NULL DEFAULT 'UNPAID',
    \`stripeSessionId\` VARCHAR(191) NULL,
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

const QUOTE_LEAD_COLUMN_MIGRATIONS: Array<{
  name: string;
  definition: string;
}> = [
  { name: "distanceMiles", definition: "DOUBLE NULL" },
  { name: "pickupLongCarry", definition: "BOOLEAN NOT NULL DEFAULT false" },
  { name: "dropoffLongCarry", definition: "BOOLEAN NOT NULL DEFAULT false" },
  { name: "dismantleCount", definition: "INTEGER NOT NULL DEFAULT 0" },
  { name: "hasSpecialtyItems", definition: "BOOLEAN NOT NULL DEFAULT false" },
  { name: "isCustomQuote", definition: "BOOLEAN NOT NULL DEFAULT false" },
  { name: "circuitBreakerReasons", definition: "TEXT NULL" },
  { name: "peakMultiplier", definition: "DOUBLE NULL" },
  { name: "peakReason", definition: "VARCHAR(191) NULL" },
  { name: "totalQuoteGbp", definition: "DOUBLE NULL" },
  { name: "depositDueGbp", definition: "DOUBLE NULL" },
  {
    name: "paymentStatus",
    definition: "VARCHAR(191) NOT NULL DEFAULT 'UNPAID'",
  },
  { name: "stripeSessionId", definition: "VARCHAR(191) NULL" },
];

async function ensureQuoteLeadColumns(): Promise<void> {
  const rows = await prisma.$queryRawUnsafe<Array<{ COLUMN_NAME: string }>>(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'QuoteLead'`
  );
  const existing = new Set(rows.map((r) => r.COLUMN_NAME));

  for (const col of QUOTE_LEAD_COLUMN_MIGRATIONS) {
    if (!existing.has(col.name)) {
      await prisma.$executeRawUnsafe(
        `ALTER TABLE \`QuoteLead\` ADD COLUMN \`${col.name}\` ${col.definition}`
      );
    }
  }
}

export async function ensureDatabaseReady(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    return;
  }

  if (!globalForPrisma.dbReadyPromise) {
    globalForPrisma.dbReadyPromise = (async () => {
      for (const stmt of MYSQL_DDL_STATEMENTS) {
        await prisma.$executeRawUnsafe(stmt);
      }
      await ensureQuoteLeadColumns();
    })().catch((err) => {
      globalForPrisma.dbReadyPromise = undefined;
      throw err;
    });
  }

  return globalForPrisma.dbReadyPromise;
}

export async function resetDatabaseTables(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured.");
  }

  globalForPrisma.dbReadyPromise = undefined;

  for (const table of ["QuoteLead", "CallbackLead", "MarketingEvent"]) {
    await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS \`${table}\``);
  }

  await ensureDatabaseReady();
}

export async function markQuoteLeadPaidInDb(params: {
  leadId?: string;
  referenceCode?: string;
  paymentStatus: "PAID" | "SIMULATED_PAID";
  sessionId: string;
  notePrefix: string;
  amountLabel: string;
}): Promise<void> {
  const where = params.leadId
    ? { id: params.leadId }
    : params.referenceCode
    ? { referenceCode: params.referenceCode }
    : null;

  if (!where) return;

  const existing = await prisma.quoteLead.findUnique({
    where,
    select: { id: true, internalNotes: true },
  });

  if (!existing) return;

  const paidNote = `${params.notePrefix}: ${params.amountLabel} (${params.sessionId})`;
  const nextNotes = existing.internalNotes?.includes(paidNote)
    ? existing.internalNotes
    : existing.internalNotes
    ? `${existing.internalNotes} | ${paidNote}`
    : paidNote;

  await prisma.quoteLead.update({
    where: { id: existing.id },
    data: {
      status: "BOOKED",
      paymentStatus: params.paymentStatus,
      stripeSessionId: params.sessionId,
      internalNotes: nextNotes,
    },
  });
}
