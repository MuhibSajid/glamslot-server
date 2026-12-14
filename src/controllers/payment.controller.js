import { Appointment } from "../models/Appointment.js";
import { Service } from "../models/Service.js";
import { env } from "../config/env.js";
import { getStripe, CURRENCY } from "../config/stripe.js";
import { AppError, asyncHandler } from "../utils/AppError.js";

// POST /api/payments/checkout/:appointmentId  (customer, own CONFIRMED + UNPAID appointment)
export const createCheckoutSession = asyncHandler(async (req, res) => {
  const appt = await Appointment.findById(req.params.appointmentId);
  if (!appt || appt.customerId !== req.user.id) throw new AppError("Appointment not found", 404);
  if (appt.status !== "confirmed") throw new AppError("Only confirmed appointments can be paid", 400);
  if (appt.paymentStatus === "paid") throw new AppError("This appointment is already paid", 400);

  const service = await Service.findById(appt.serviceId).lean();

  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    customer_email: req.user.email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: CURRENCY,
          unit_amount: Math.round(appt.servicePrice * 100), // price snapshot taken at booking
          product_data: {
            name: service?.serviceName || "Salon appointment",
            description: `${appt.appointmentDate} at ${appt.timeSlot}`,
          },
        },
      },
    ],
    metadata: { appointmentId: String(appt._id), customerId: appt.customerId },
    payment_intent_data: { metadata: { appointmentId: String(appt._id) } },
    success_url: `${env.clientUrl}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${env.clientUrl}/payment-cancel?appointment_id=${appt._id}`,
  });

  res.json({ success: true, url: session.url });
});

// GET /api/payments/status/:appointmentId
// The success page uses this to show the REAL state from our DB (set only by the webhook).
export const paymentStatus = asyncHandler(async (req, res) => {
  const appt = await Appointment.findById(req.params.appointmentId, "customerId paymentStatus status").lean();
  if (!appt || appt.customerId !== req.user.id) throw new AppError("Appointment not found", 404);
  res.json({ success: true, data: { paymentStatus: appt.paymentStatus, status: appt.status } });
});

// GET /api/payments/session/:sessionId  -> maps a Stripe session to our appointment (for the success page)
export const sessionLookup = asyncHandler(async (req, res) => {
  const session = await getStripe().checkout.sessions.retrieve(req.params.sessionId);
  if (session.metadata?.customerId !== req.user.id) throw new AppError("Session not found", 404);
  const appt = await Appointment.findById(session.metadata.appointmentId, "paymentStatus status").lean();
  res.json({ success: true, data: { appointmentId: session.metadata.appointmentId, paymentStatus: appt?.paymentStatus || "unpaid" } });
});
