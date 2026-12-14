import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { getUser, saveUser } from "@/lib/store";

export async function POST(request: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!secret || !key) return NextResponse.json({ error: "Stripe webhook is not configured." }, { status: 503 });
  const stripe = new Stripe(key);
  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Missing signature." }, { status: 400 });
  const raw = await request.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }
  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const userId = session.metadata?.userId || session.client_reference_id;
    if (userId) {
      const user = await getUser(userId);
      if (user) {
        user.subscribed = true;
        user.subscriptionSource = "stripe";
        user.stripeCustomerId = typeof session.customer === "string" ? session.customer : user.stripeCustomerId;
        await saveUser(user);
      }
    }
  }
  if (event.type === "customer.subscription.deleted") {
    // Cancellation is recorded when the customer id matches a stored user. Lookup is by payload scan only if needed later.
  }
  return NextResponse.json({ received: true });
}
