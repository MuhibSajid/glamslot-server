import { env } from "../config/env.js";
import { getStripe, CURRENCY } from "../config/stripe.js";
import { Appointment } from "../models/Appointment.js";
import { Transaction } from "../models/Transaction.js";

async function markPaid(session) {
  const appointmentId = session.metadata?.appointmentId;
  if (!appointmentId || session.payment_status !== "paid") return;

  const appt = await Appointment.findById(appointmentId);
  if (!appt) return console.warn(`[webhook] appointment ${appointmentId} not found`);

  const amount = (session.amount_total ?? 0) / 100;
  if (session.currency !== CURRENCY || Math.abs(amount - appt.servicePrice) > 0.001) {
    return console.warn(`[webhook] amount mismatch for appointment ${appointmentId}`);
  }

  // Idempotent: Stripe retries events; stripeSessionId is unique.
  try {
    await Transaction.create({
      appointmentId: appt._id,
      customerId: appt.customerId,
      amount,
      currency: session.currency,
      stripeSessionId: session.id,
      status: "paid",
    });
  } catch (err) {
    if (err.code !== 11000) throw err;
  }
  await Appointment.updateOne({ _id: appt._id }, { $set: { paymentStatus: "paid" } });
}

async function recordFailed(session) {
  const appointmentId = session.metadata?.appointmentId;
  const appt = appointmentId && (await Appointment.findById(appointmentId));
  if (!appt) return;
  try {
    await Transaction.create({
      appointmentId: appt._id,
      customerId: appt.customerId,
      amount: (session.amount_total ?? 0) / 100,
      currency: session.currency || CURRENCY,
      stripeSessionId: session.id,
      status: "failed",
    });
  } catch (err) {
    if (err.code !== 11000) throw err;
  }
}

// POST /api/webhooks/stripe  — body MUST be the raw buffer (see app.js)
export async function stripeWebhook(req, res) {
  let event;
  try {
    event = getStripe().webhooks.constructEvent(req.body, req.headers["stripe-signature"], env.stripeWebhookSecret);
  } catch (err) {
    console.warn("[webhook] signature verification failed:", err.message);
    return res.status(400).send("Webhook signature verification failed");
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        await markPaid(event.data.object);
        break;
      case "checkout.session.async_payment_failed":
        await recordFailed(event.data.object);
        break;
      default:
        break;
    }
    res.json({ received: true });
  } catch (err) {
    console.error("[webhook] handler error:", err);
    res.status(500).send("Webhook handler error"); // Stripe will retry
  }
}
