export const VALID_PLANS = ['free', 'pro'] as const;
export type PlanId = (typeof VALID_PLANS)[number];

export function normalizePlan(value: string | null | undefined): PlanId {
  const normalized = (value ?? '').trim().toLowerCase();
  return normalized === 'pro' ? 'pro' : 'free';
}

export function buildRegisterHref(registerPath: string, plan?: string | null): string {
  const validPlan = normalizePlan(plan);
  const separator = registerPath.includes('?') ? '&' : '?';
  return `${registerPath}${separator}plan=${validPlan}`;
}
