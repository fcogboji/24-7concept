export type PlanId = "starter" | "pro";

export type PricingTier = {
  id?: PlanId;
  name: string;
  blurb: string;
  monthly: number;
  features: string[];
  cta: string;
  highlight: boolean;
  enterprise?: boolean;
};

export function formatPrice(amount: number): string {
  const rounded = Math.round(amount);
  return `$${rounded.toLocaleString("en-US")}`;
}

export const TRIAL_PERIOD_DAYS = 14;

export const PHONE_LINE_ADD_ON = 7;

export const PRICING_TIERS: PricingTier[] = [
  {
    id: "starter",
    name: "Starter",
    blurb: "For small sites testing the waters.",
    monthly: 55,
    features: [
      "500 assistant replies / month",
      "30 AI phone minutes / month · 1 concurrent call · 1 phone number",
      "Website widget, live chat, WhatsApp, and click-to-call",
      "Lead capture, booking, and team follow-up",
      "Email support",
    ],
    cta: "Start free trial",
    highlight: false,
  },
  {
    id: "pro",
    name: "Pro",
    blurb: "For teams handling real visitor volume.",
    monthly: 159,
    features: [
      "5,000 assistant replies / month",
      "150 AI phone minutes / month · 3 concurrent calls · 1 phone number",
      "Built-in booking + email notifications",
      "Webhook handoff for CRM workflows",
      "Lead, visitor & conversion analytics",
      "Priority support",
    ],
    cta: "Get started",
    highlight: true,
  },
  {
    name: "Enterprise",
    blurb: "For large teams with custom needs.",
    monthly: 0,
    features: [
      "Custom phone minutes & concurrency",
      "Quoted for 2,000–10,000+ minutes after we know your voice cost",
      "SSO & advanced security",
      "Custom SLA & dedicated support",
      "Custom integrations",
    ],
    cta: "Request a call",
    highlight: false,
    enterprise: true,
  },
];
