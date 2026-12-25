import Stripe from "stripe";
import { getAppUrlForStripeRedirects } from "@/lib/public-app-url";
import { getStripeCheckoutConfigIssue, STRIPE_PRICE_ENV_HINT } from "@/lib/stripe-env";
import { TRIAL_PERIOD_DAYS, type PlanId } from "@/lib/pricing";

export type CheckoutResult =
  | { ok: true; url: string }
  | { ok: false; status: number; body: { error: string; code?: string } };

export async function createStripeCheckoutForUser(
  user: { id: string; email: string | null },
  plan: PlanId = "pro",
): Promise<CheckoutResult> {
  if (!user.email) {
    return { ok: false, status: 401, body: { error: "Unauthorized" } };
  }

  const cfg = getStripeCheckoutConfigIssue(plan);
  if (!cfg.ok) {
    const envHint = STRIPE_PRICE_ENV_HINT[plan];
    const error =
      cfg.code === "MISSING_STRIPE_SECRET"
        ? "Stripe secret key is not set on the server. Add STRIPE_SECRET_KEY (or STRIPE_API_KEY) in your deployment environment and redeploy."
        : `Stripe ${plan} price id is not set. Add ${envHint} with your recurring price id (price_…) from Stripe → Products, in the server environment, then redeploy.`;
    return { ok: false, status: 503, body: { error, code: cfg.code } };
  }

  const appUrl = (await getAppUrlForStripeRedirects()).replace(/\/$/, "");
  const stripe = new Stripe(cfg.secretKey, { apiVersion: "2026-03-25.dahlia" });

  try {
    const checkout = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer_email: user.email,
      line_items: [{ price: cfg.priceId, quantity: 1 }],
      success_url: `${appUrl}/dashboard?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/dashboard?checkout=cancel`,
      metadata: { userId: user.id, plan },
      allow_promotion_codes: true,
      // Card is collected up front; Stripe charges nothing until the trial ends.
      payment_method_collection: "always",
      subscription_data: { trial_period_days: TRIAL_PERIOD_DAYS, metadata: { plan } },
    });

    if (!checkout.url) {
      return { ok: false, status: 500, body: { error: "No checkout URL" } };
    }
    return { ok: true, url: checkout.url };
  } catch (e) {
    console.error("[checkout/stripe] sessions.create failed", e);
    return {
      ok: false,
      status: 502,
      body: {
        error:
          "Stripe rejected checkout. Confirm the secret key mode (test/live) matches the price id and that the price id is for a subscription.",
        code: "STRIPE_CHECKOUT_FAILED",
      },
    };
  }
}
