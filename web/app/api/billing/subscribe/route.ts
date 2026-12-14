import { NextResponse } from "next/server";
import Stripe from "stripe";
import { appBaseUrl, credentials } from "@/lib/config";
import { isResponse, requireUser } from "@/lib/guard";
import { saveUser } from "@/lib/store";

export async function POST() {
  const result = await requireUser();
  if (isResponse(result)) return result;
  const user = result.user;

  if (!credentials().stripe) {
    if (!user.localSetup) {
      return NextResponse.json({ error: "STRIPE_SECRET_KEY is not set, so checkout cannot start." }, { status: 503 });
    }
    user.subscribed = true;
    user.subscriptionSource = "local-setup";
    user.renewalDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    await saveUser(user);
    return NextResponse.json({ ok: true, next: "/onboarding", local: true });
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  const priceId = process.env.STRIPE_PRICE_ID?.trim();
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    success_url: `${appBaseUrl()}/subscribe?success=1&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appBaseUrl()}/subscribe?canceled=1`,
    customer_email: user.email || undefined,
    client_reference_id: user.id,
    line_items: priceId
      ? [{ price: priceId, quantity: 1 }]
      : [
          {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: 2000,
              recurring: { interval: "month" },
              product_data: { name: "Tech Job Apply", description: "Monthly subscription" },
            },
          },
        ],
    metadata: { userId: user.id },
  });
  return NextResponse.json({ ok: true, url: session.url });
}
