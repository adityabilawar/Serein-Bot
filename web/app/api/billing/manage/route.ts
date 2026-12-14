import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { appBaseUrl, credentials } from "@/lib/config";
import { isResponse, requireUser } from "@/lib/guard";
import { saveUser } from "@/lib/store";

export async function POST(request: NextRequest) {
  const result = await requireUser();
  if (isResponse(result)) return result;
  const body = (await request.json().catch(() => ({}))) as { action?: string };
  const user = result.user;

  if (body.action === "pause") {
    user.subscriptionPaused = true;
    user.preferences.paused = true;
    await saveUser(user);
    return NextResponse.json({ ok: true });
  }
  if (body.action === "resume") {
    user.subscriptionPaused = false;
    user.preferences.paused = false;
    await saveUser(user);
    return NextResponse.json({ ok: true });
  }
  if (body.action === "cancel") {
    if (user.subscriptionSource === "stripe" && user.stripeCustomerId && credentials().stripe) {
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
      const portal = await stripe.billingPortal.sessions.create({
        customer: user.stripeCustomerId,
        return_url: `${appBaseUrl()}/account`,
      });
      return NextResponse.json({ ok: true, url: portal.url });
    }
    user.subscribed = false;
    user.subscriptionSource = "none";
    user.preferences.paused = true;
    await saveUser(user);
    return NextResponse.json({ ok: true, next: "/subscribe" });
  }
  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
