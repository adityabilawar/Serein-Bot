import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { credentials } from "@/lib/config";
import { isResponse, requireUser } from "@/lib/guard";
import { saveUser } from "@/lib/store";

export async function POST(request: NextRequest) {
  const result = await requireUser();
  if (isResponse(result)) return result;
  if (!credentials().stripe) return NextResponse.json({ error: "Stripe is not configured." }, { status: 503 });
  const body = (await request.json()) as { sessionId?: string };
  if (!body.sessionId) return NextResponse.json({ error: "Missing session." }, { status: 400 });
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  const session = await stripe.checkout.sessions.retrieve(body.sessionId);
  if (session.client_reference_id !== result.user.id && session.metadata?.userId !== result.user.id) {
    return NextResponse.json({ error: "Checkout session does not belong to this account." }, { status: 403 });
  }
  if (session.status !== "complete" && session.payment_status !== "paid") {
    return NextResponse.json({ error: "Checkout is not complete." }, { status: 402 });
  }
  result.user.subscribed = true;
  result.user.subscriptionSource = "stripe";
  result.user.stripeCustomerId = typeof session.customer === "string" ? session.customer : undefined;
  result.user.renewalDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  await saveUser(result.user);
  return NextResponse.json({ ok: true, next: "/onboarding" });
}
