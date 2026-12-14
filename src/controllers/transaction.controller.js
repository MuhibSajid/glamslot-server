import { Transaction } from "../models/Transaction.js";
import { Appointment } from "../models/Appointment.js";
import { User } from "../models/User.js";
import { asyncHandler } from "../utils/AppError.js";

const shape = ({ appointmentId, ...t }) => ({
  ...t,
  appointmentId: appointmentId?._id,
  service: appointmentId?.serviceId || null,
});

const populateOpts = { path: "appointmentId", select: "serviceId appointmentDate timeSlot", populate: { path: "serviceId", select: "serviceName image" } };

export const myTransactions = asyncHandler(async (req, res) => {
  const items = await Transaction.find({ customerId: req.user.id }).populate(populateOpts).sort({ createdAt: -1 }).lean();
  res.json({ success: true, data: items.map(shape) });
});

// Admin: read-only list
export const allTransactions = asyncHandler(async (req, res) => {
  const items = await Transaction.find().populate(populateOpts).sort({ createdAt: -1 }).lean();
  const ids = [...new Set(items.map((t) => t.customerId))];
  const users = await User.find({ _id: { $in: ids } }, "name email").lean();
  const map = Object.fromEntries(users.map((u) => [String(u._id), u]));
  res.json({ success: true, data: items.map((t) => ({ ...shape(t), customer: map[t.customerId] || null })) });
});
