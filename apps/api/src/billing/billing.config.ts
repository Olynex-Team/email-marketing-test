export enum PlanTier {
  FREE = 'FREE',
  STARTER = 'STARTER',
  PRO = 'PRO',
  BUSINESS = 'BUSINESS',
}

export interface PlanLimits {
  transactionalEmails: number;
  campaignEmails: number;
  activeContacts: number;
  workspaceMembers: number;
  customDomains: number;
}

export const PLAN_LIMITS: Record<PlanTier, PlanLimits> = {
  [PlanTier.FREE]: {
    transactionalEmails: 1000,
    campaignEmails: 0,
    activeContacts: 500,
    workspaceMembers: 1,
    customDomains: 0,
  },
  [PlanTier.STARTER]: {
    transactionalEmails: 10000,
    campaignEmails: 10000,
    activeContacts: 5000,
    workspaceMembers: 3,
    customDomains: 1,
  },
  [PlanTier.PRO]: {
    transactionalEmails: 50000,
    campaignEmails: 50000,
    activeContacts: 20000,
    workspaceMembers: 10,
    customDomains: -1, // Unlimited
  },
  [PlanTier.BUSINESS]: {
    transactionalEmails: 1000000,
    campaignEmails: 1000000,
    activeContacts: 1000000,
    workspaceMembers: 100,
    customDomains: -1,
  },
};

export const getPlanLimits = (plan: string): PlanLimits => {
  const normalizedPlan = (plan?.toUpperCase() as PlanTier) || PlanTier.FREE;
  return PLAN_LIMITS[normalizedPlan] || PLAN_LIMITS[PlanTier.FREE];
};

export const getPriceIdForPlan = (plan: string): string => {
  switch (plan.toUpperCase()) {
    case PlanTier.STARTER:
      return process.env.STRIPE_STARTER_PRICE_ID!;
    case PlanTier.PRO:
      return process.env.STRIPE_PRO_PRICE_ID!;
    case PlanTier.BUSINESS:
      return process.env.STRIPE_BUSINESS_PRICE_ID!;
    default:
      throw new Error(`Invalid plan for checkout: ${plan}`);
  }
};
