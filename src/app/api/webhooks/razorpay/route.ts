import { NextResponse } from "next/server";
import { log } from "@/lib/log";
import { getPaymentProvider, handlePaymentWebhook } from "@/modules/payments/service";

/**
 * Razorpay → Nukkad. Configure in Razorpay Dashboard → Webhooks → payment_link.* events.
 * Also served at /api/v1/webhooks/razorpay/store; this path stays until the dashboard setting moves.
 */
export async function POST(request: Request) {
  const provider = getPaymentProvider();
  if (!provider) return NextResponse.json({ error: "payments not configured" }, { status: 503 });

  const rawBody = await request.text(); // must be the raw body for signature verification
  if (!provider.verifyWebhook(rawBody, request.headers.get("x-razorpay-signature"))) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  try {
    const result = await handlePaymentWebhook(provider, rawBody, request.headers.get("x-razorpay-event-id"));
    return NextResponse.json(result);
  } catch (e) {
    log.error("webhook.razorpay_failed", { error: e });
    return NextResponse.json({ error: "processing failed" }, { status: 500 }); // provider will retry
  }
}
