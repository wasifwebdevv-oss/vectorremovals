import { PrismaClient, type QuoteLead } from "@prisma/client";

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
    \`pickupPropertyType\` VARCHAR(191) NULL,
    \`dropoffPropertyType\` VARCHAR(191) NULL,
    \`vanSize\` VARCHAR(191) NOT NULL,
    \`vehicleLabel\` VARCHAR(191) NULL,
    \`helpers\` VARCHAR(191) NOT NULL,
    \`largeItems\` TEXT NULL,
    \`approxBoxes\` INTEGER NULL,
    \`inventoryItemCount\` INTEGER NOT NULL DEFAULT 0,
    \`inventoryVolumeM3\` DOUBLE NULL,
    \`inventoryJson\` TEXT NULL,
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
    \`packageTier\` VARCHAR(191) NOT NULL DEFAULT 'standard',
    \`congestionFeeGbp\` DOUBLE NOT NULL DEFAULT 0,
    \`midweekSavingsGbp\` DOUBLE NOT NULL DEFAULT 0,
    \`regionalMultiplier\` DOUBLE NOT NULL DEFAULT 1.0,
    \`depositRate\` DOUBLE NOT NULL DEFAULT 0.2,
    \`needsClearanceCrossSell\` BOOLEAN NOT NULL DEFAULT false,
    \`peakMultiplier\` DOUBLE NULL,
    \`peakReason\` VARCHAR(191) NULL,
    \`totalQuoteGbp\` DOUBLE NULL,
    \`depositDueGbp\` DOUBLE NULL,
    \`balanceDueGbp\` DOUBLE NULL,
    \`paymentStatus\` VARCHAR(191) NOT NULL DEFAULT 'UNPAID',
    \`paymentMethod\` VARCHAR(191) NULL,
    \`balancePaidAt\` DATETIME(3) NULL,
    \`stripeSessionId\` VARCHAR(191) NULL,
    \`assignedDriver\` VARCHAR(191) NULL,
    \`assignedVan\` VARCHAR(191) NULL,
    \`checklistJson\` TEXT NULL,
    \`lostReason\` VARCHAR(191) NULL,
    \`hasOverloadSpaces\` BOOLEAN NOT NULL DEFAULT false,
    \`marketingOptIn\` BOOLEAN NOT NULL DEFAULT true,
    \`unsubscribedAt\` DATETIME(3) NULL,
    \`lastEmailedAt\` DATETIME(3) NULL,
    \`hasUnreadReply\` BOOLEAN NOT NULL DEFAULT false,
    \`lastRepliedAt\` DATETIME(3) NULL,
    \`followUpDate\` VARCHAR(191) NULL,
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
  `CREATE TABLE IF NOT EXISTS \`EmailTemplate\` (
    \`id\` VARCHAR(191) NOT NULL,
    \`slug\` VARCHAR(191) NOT NULL,
    \`name\` VARCHAR(191) NOT NULL,
    \`category\` VARCHAR(191) NOT NULL DEFAULT 'LIFECYCLE',
    \`subject\` VARCHAR(191) NOT NULL,
    \`bodyText\` TEXT NOT NULL,
    \`isActive\` BOOLEAN NOT NULL DEFAULT true,
    \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    \`updatedAt\` DATETIME(3) NOT NULL,

    UNIQUE INDEX \`EmailTemplate_slug_key\`(\`slug\`),
    PRIMARY KEY (\`id\`)
  ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`EmailLog\` (
    \`id\` VARCHAR(191) NOT NULL,
    \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    \`leadId\` VARCHAR(191) NULL,
    \`referenceCode\` VARCHAR(191) NULL,
    \`toEmail\` VARCHAR(191) NOT NULL,
    \`toName\` VARCHAR(191) NULL,
    \`templateSlug\` VARCHAR(191) NULL,
    \`subject\` VARCHAR(191) NOT NULL,
    \`bodyPreview\` TEXT NOT NULL,
    \`direction\` VARCHAR(191) NOT NULL DEFAULT 'OUTBOUND',
    \`status\` VARCHAR(191) NOT NULL DEFAULT 'SENT',
    \`campaignName\` VARCHAR(191) NULL,
    \`paymentLinkUrl\` TEXT NULL,
    \`errorMessage\` TEXT NULL,

    PRIMARY KEY (\`id\`)
  ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`PromoCode\` (
    \`id\` VARCHAR(191) NOT NULL,
    \`code\` VARCHAR(191) NOT NULL,
    \`discountType\` VARCHAR(191) NOT NULL DEFAULT 'PERCENT',
    \`discountValue\` DOUBLE NOT NULL,
    \`minOrderGbp\` DOUBLE NOT NULL DEFAULT 0,
    \`maxUses\` INTEGER NULL,
    \`timesUsed\` INTEGER NOT NULL DEFAULT 0,
    \`expiresAt\` VARCHAR(191) NULL,
    \`isActive\` BOOLEAN NOT NULL DEFAULT true,
    \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX \`PromoCode_code_key\`(\`code\`),
    PRIMARY KEY (\`id\`)
  ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`AdminSetting\` (
    \`key\` VARCHAR(191) NOT NULL,
    \`valueJson\` TEXT NOT NULL,
    \`updatedAt\` DATETIME(3) NOT NULL,

    PRIMARY KEY (\`key\`)
  ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
];

const QUOTE_LEAD_COLUMN_MIGRATIONS: Array<{
  name: string;
  definition: string;
}> = [
  { name: "pickupPropertyType", definition: "VARCHAR(191) NULL" },
  { name: "dropoffPropertyType", definition: "VARCHAR(191) NULL" },
  { name: "vehicleLabel", definition: "VARCHAR(191) NULL" },
  { name: "inventoryItemCount", definition: "INTEGER NOT NULL DEFAULT 0" },
  { name: "inventoryVolumeM3", definition: "DOUBLE NULL" },
  { name: "inventoryJson", definition: "TEXT NULL" },
  { name: "distanceMiles", definition: "DOUBLE NULL" },
  { name: "pickupLongCarry", definition: "BOOLEAN NOT NULL DEFAULT false" },
  { name: "dropoffLongCarry", definition: "BOOLEAN NOT NULL DEFAULT false" },
  { name: "dismantleCount", definition: "INTEGER NOT NULL DEFAULT 0" },
  { name: "hasSpecialtyItems", definition: "BOOLEAN NOT NULL DEFAULT false" },
  { name: "isCustomQuote", definition: "BOOLEAN NOT NULL DEFAULT false" },
  { name: "circuitBreakerReasons", definition: "TEXT NULL" },
  { name: "packageTier", definition: "VARCHAR(191) NOT NULL DEFAULT 'standard'" },
  { name: "congestionFeeGbp", definition: "DOUBLE NOT NULL DEFAULT 0" },
  { name: "midweekSavingsGbp", definition: "DOUBLE NOT NULL DEFAULT 0" },
  { name: "regionalMultiplier", definition: "DOUBLE NOT NULL DEFAULT 1.0" },
  { name: "depositRate", definition: "DOUBLE NOT NULL DEFAULT 0.2" },
  { name: "needsClearanceCrossSell", definition: "BOOLEAN NOT NULL DEFAULT false" },
  { name: "peakMultiplier", definition: "DOUBLE NULL" },
  { name: "peakReason", definition: "VARCHAR(191) NULL" },
  { name: "totalQuoteGbp", definition: "DOUBLE NULL" },
  { name: "depositDueGbp", definition: "DOUBLE NULL" },
  { name: "balanceDueGbp", definition: "DOUBLE NULL" },
  {
    name: "paymentStatus",
    definition: "VARCHAR(191) NOT NULL DEFAULT 'UNPAID'",
  },
  { name: "paymentMethod", definition: "VARCHAR(191) NULL" },
  { name: "balancePaidAt", definition: "DATETIME(3) NULL" },
  { name: "stripeSessionId", definition: "VARCHAR(191) NULL" },
  { name: "assignedDriver", definition: "VARCHAR(191) NULL" },
  { name: "assignedVan", definition: "VARCHAR(191) NULL" },
  { name: "checklistJson", definition: "TEXT NULL" },
  { name: "lostReason", definition: "VARCHAR(191) NULL" },
  { name: "hasOverloadSpaces", definition: "BOOLEAN NOT NULL DEFAULT false" },
  { name: "marketingOptIn", definition: "BOOLEAN NOT NULL DEFAULT true" },
  { name: "unsubscribedAt", definition: "DATETIME(3) NULL" },
  { name: "lastEmailedAt", definition: "DATETIME(3) NULL" },
  { name: "hasUnreadReply", definition: "BOOLEAN NOT NULL DEFAULT false" },
  { name: "lastRepliedAt", definition: "DATETIME(3) NULL" },
  { name: "followUpDate", definition: "VARCHAR(191) NULL" },
];

const EMAIL_LOG_COLUMN_MIGRATIONS: Array<{
  name: string;
  definition: string;
}> = [
  { name: "direction", definition: "VARCHAR(191) NOT NULL DEFAULT 'OUTBOUND'" },
];

async function ensureTableColumns(
  tableName: string,
  migrations: Array<{ name: string; definition: string }>
): Promise<void> {
  const rows = await prisma.$queryRawUnsafe<Array<{ COLUMN_NAME: string }>>(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${tableName}'`
  );
  const existing = new Set(rows.map((r) => r.COLUMN_NAME));

  for (const col of migrations) {
    if (!existing.has(col.name)) {
      await prisma.$executeRawUnsafe(
        `ALTER TABLE \`${tableName}\` ADD COLUMN \`${col.name}\` ${col.definition}`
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
      await ensureTableColumns("QuoteLead", QUOTE_LEAD_COLUMN_MIGRATIONS);
      await ensureTableColumns("EmailLog", EMAIL_LOG_COLUMN_MIGRATIONS);
    })().catch((err) => {
      globalForPrisma.dbReadyPromise = undefined;
      throw err;
    });
  }

  return globalForPrisma.dbReadyPromise;
}

export async function resetDatabaseTables(): Promise<void> {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.ALLOW_DESTRUCTIVE_DB_RESET !== "true"
  ) {
    throw new Error(
      "Refusing to drop MySQL tables: destructive database reset is disabled to protect live data."
    );
  }

  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured.");
  }

  globalForPrisma.dbReadyPromise = undefined;

  for (const table of [
    "QuoteLead",
    "CallbackLead",
    "MarketingEvent",
    "EmailTemplate",
    "EmailLog",
    "PromoCode",
    "AdminSetting",
  ]) {
    await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS \`${table}\``);
  }

  await ensureDatabaseReady();
}

export async function markQuoteLeadPaidInDb(params: {
  leadId?: string;
  referenceCode?: string;
  paymentStatus:
    | "PAID"
    | "PRE_AUTHORIZED"
    | "SIMULATED_PAID"
    | "BALANCE_PAID"
    | "REFUNDED"
    | "UNPAID";
  sessionId: string;
  notePrefix: string;
  amountLabel: string;
}): Promise<QuoteLead | null> {
  const where = params.leadId
    ? { id: params.leadId }
    : params.referenceCode
    ? { referenceCode: params.referenceCode }
    : null;

  if (!where) return null;

  const existing = await prisma.quoteLead.findUnique({
    where,
    select: { id: true, status: true, paymentStatus: true, stripeSessionId: true },
  });

  if (!existing) return null;

  // Never downgrade a paid-in-full booking back to deposit-paid on delayed webhooks
  const effectivePaymentStatus =
    existing.paymentStatus === "BALANCE_PAID" &&
    (params.paymentStatus === "PAID" ||
      params.paymentStatus === "PRE_AUTHORIZED" ||
      params.paymentStatus === "SIMULATED_PAID")
      ? "BALANCE_PAID"
      : params.paymentStatus;

  const nextLeadStatus =
    effectivePaymentStatus === "UNPAID" || effectivePaymentStatus === "REFUNDED"
      ? existing.status === "COMPLETED" || existing.status === "LOST"
        ? existing.status
        : "QUOTED"
      : existing.status === "COMPLETED"
      ? "COMPLETED"
      : "BOOKED";

  return prisma.quoteLead.update({
    where: { id: existing.id },
    data: {
      status: nextLeadStatus,
      paymentStatus: effectivePaymentStatus,
      paymentMethod: "STRIPE",
      stripeSessionId: params.sessionId || existing.stripeSessionId,
      ...(effectivePaymentStatus === "BALANCE_PAID"
        ? { balancePaidAt: new Date() }
        : effectivePaymentStatus === "UNPAID" || effectivePaymentStatus === "REFUNDED"
        ? { balancePaidAt: null }
        : {}),
    },
  });
}
