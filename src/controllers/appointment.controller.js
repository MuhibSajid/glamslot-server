import { Appointment } from "../models/Appointment.js";
import { Service } from "../models/Service.js";
import { User } from "../models/User.js";
import { AppError, asyncHandler } from "../utils/AppError.js";
import { TIME_SLOTS, todayISO, isValidDate } from "../utils/slots.js";

const ACTIVE = ["pending", "confirmed"];

async function attachCustomers(items) {
  const ids = [...new Set(items.map((a) => a.customerId))];
  const users = await User.find({ _id: { $in: ids } }, "name email image").lean();
  const map = Object.fromEntries(users.map((u) => [String(u._id), u]));
  return items.map((a) => ({ ...a, customer: map[a.customerId] || null }));
}

// GET /api/appointments/slots?serviceId=&date=  -> which slots are already taken
export const getSlots = asyncHandler(async (req, res) => {
  const { serviceId, date } = req.query;
  if (!serviceId || !isValidDate(date)) throw new AppError("serviceId and a valid date (YYYY-MM-DD) are required", 400);
  const booked = await Appointment.find({ serviceId, appointmentDate: date, status: { $in: ACTIVE } }).distinct("timeSlot");
  res.json({ success: true, data: TIME_SLOTS.map((slot) => ({ slot, available: !booked.includes(slot) })) });
});

// POST /api/appointments  (customer only)
export const createAppointment = asyncHandler(async (req, res) => {
  const { serviceId, appointmentDate, timeSlot, message } = req.body;

  if (!isValidDate(appointmentDate)) throw new AppError("Please choose a valid date", 400);
  if (appointmentDate < todayISO()) throw new AppError("Appointment date cannot be in the past", 400);
  if (!TIME_SLOTS.includes(timeSlot)) throw new AppError("Please choose a valid time slot", 400);

  const service = await Service.findById(serviceId).lean();
  if (!service) throw new AppError("Service not found", 404);
  if (service.status !== "active") throw new AppError("This service is currently unavailable for booking", 400);

  const taken = await Appointment.exists({ serviceId, appointmentDate, timeSlot, status: { $in: ACTIVE } });
  if (taken) throw new AppError("This time slot is already booked. Please pick another one.", 409);

  // One customer cannot hold two active appointments at the same date and time
  const clash = await Appointment.exists({ customerId: req.user.id, appointmentDate, timeSlot, status: { $in: ACTIVE } });
  if (clash) throw new AppError("You already have an appointment at this date and time", 409);

  try {
    const appt = await Appointment.create({
      serviceId,
      customerId: req.user.id,
      appointmentDate,
      timeSlot,
      message,
      servicePrice: service.price, // snapshot: later price changes don't affect this booking
    });
    res.status(201).json({ success: true, data: appt });
  } catch (err) {
    if (err.code === 11000) throw new AppError("This time slot was just booked. Please pick another one.", 409);
    throw err;
  }
});

// GET /api/appointments/mine
export const myAppointments = asyncHandler(async (req, res) => {
  const items = await Appointment.find({ customerId: req.user.id })
    .populate("serviceId", "serviceName category image duration")
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, data: items.map(({ serviceId, ...a }) => ({ ...a, serviceId: serviceId?._id, service: serviceId })) });
});

// GET /api/appointments  (admin)
export const allAppointments = asyncHandler(async (req, res) => {
  const filter = {};
  if (["pending", "confirmed", "cancelled"].includes(req.query.status)) filter.status = req.query.status;
  const items = await Appointment.find(filter).populate("serviceId", "serviceName category image").sort({ createdAt: -1 }).lean();
  const withCustomers = await attachCustomers(items);
  res.json({ success: true, data: withCustomers.map(({ serviceId, ...a }) => ({ ...a, serviceId: serviceId?._id, service: serviceId })) });
});

// PATCH /api/appointments/:id/cancel  (customer: own PENDING only)
export const customerCancel = asyncHandler(async (req, res) => {
  const appt = await Appointment.findById(req.params.id);
  if (!appt || appt.customerId !== req.user.id) throw new AppError("Appointment not found", 404);
  if (appt.status !== "pending") throw new AppError("Only pending appointments can be cancelled", 400);
  appt.status = "cancelled";
  await appt.save();
  res.json({ success: true, data: appt });
});

// PATCH /api/appointments/:id/confirm  (admin: PENDING only)
export const adminConfirm = asyncHandler(async (req, res) => {
  const appt = await Appointment.findById(req.params.id);
  if (!appt) throw new AppError("Appointment not found", 404);
  if (appt.status !== "pending") throw new AppError("Only pending appointments can be confirmed", 400);
  appt.status = "confirmed";
  await appt.save();
  res.json({ success: true, data: appt });
});

// PATCH /api/appointments/:id/admin-cancel  (admin: pending or confirmed)
export const adminCancel = asyncHandler(async (req, res) => {
  const appt = await Appointment.findById(req.params.id);
  if (!appt) throw new AppError("Appointment not found", 404);
  if (!ACTIVE.includes(appt.status)) throw new AppError("This appointment is already cancelled", 400);
  if (appt.paymentStatus === "paid") throw new AppError("Paid appointments cannot be cancelled here (refund needed)", 409);
  appt.status = "cancelled";
  await appt.save();
  res.json({ success: true, data: appt });
});
