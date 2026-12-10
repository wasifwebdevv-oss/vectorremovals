export function stripWrappingQuotes(raw?: string): string {
  const trimmed = (raw || "").trim();
  const hasDouble =
    trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2;
  const hasSingle =
    trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2;
  return hasDouble || hasSingle ? trimmed.slice(1, -1).trim() : trimmed;
}

export function isEnvFlagTrue(raw?: string): boolean {
  const val = stripWrappingQuotes(raw).toLowerCase();
  return val === "true" || val === "1";
}

export function isQuoteTestModeEnabledServer(): boolean {
  return (
    isEnvFlagTrue(process.env.QUOTE_TEST_MODE) ||
    isEnvFlagTrue(process.env.NEXT_PUBLIC_QUOTE_TEST_MODE)
  );
}

export function getNormalizedEnv(name: string): string {
  return stripWrappingQuotes(process.env[name]);
}

export function getNormalizedStripeSecret(): string {
  return stripWrappingQuotes(process.env.STRIPE_SECRET_KEY);
}

export function getNormalizedStripeWebhookSecret(): string {
  return stripWrappingQuotes(process.env.STRIPE_WEBHOOK_SECRET);
}

export function isStripeSimulatorEnabledServer(): boolean {
  if (getNormalizedStripeSecret()) return false;
  return (
    isEnvFlagTrue(process.env.STRIPE_TEST_MODE) ||
    process.env.NODE_ENV !== "production"
  );
}

export function isOnlinePaymentActiveServer(): boolean {
  return Boolean(getNormalizedStripeSecret()) || isStripeSimulatorEnabledServer();
}
