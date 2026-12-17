import crypto from 'node:crypto';

export type ServerPlanId = 'monthly' | 'quarterly' | 'semiannual' | 'annual';

export const PLAN_CATALOG: Record<
  ServerPlanId,
  { name: string; months: number; priceCents: number }
> = {
  monthly: { name: 'Plan Mensual', months: 1, priceCents: 590 },
  quarterly: { name: 'Plan Trimestral', months: 3, priceCents: 1500 },
  semiannual: { name: 'Plan Semestral', months: 6, priceCents: 2850 },
  annual: { name: 'Plan Anual', months: 12, priceCents: 5400 },
};

export const HARDWARE_PRICE_CENTS = 2500;
export const INITIAL_ADMIN_EMAIL = 'thushakk4@gmail.com';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRandomCode(prefix = 'HMN', length = 6): string {
  const bytes = crypto.randomBytes(length);
  let suffix = '';
  for (let i = 0; i < length; i++) {
    suffix += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `${prefix}-${suffix}`;
}

export function addMonths(baseDate: Date, months: number): Date {
  const next = new Date(baseDate.getTime());
  next.setMonth(next.getMonth() + months);
  return next;
}

export function safeJsonArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}
