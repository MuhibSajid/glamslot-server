import { User } from "../models/User.js";
import { Service } from "../models/Service.js";
import { Appointment } from "../models/Appointment.js";
import { Transaction } from "../models/Transaction.js";
import { asyncHandler } from "../utils/AppError.js";

export const adminStats = asyncHandler(async (req, res) => {
  const year = String(new Date().getFullYear());
  const [customers, activeServices, total, pending, confirmed, paidCount, monthly] = await Promise.all([
    User.countDocuments({ role: "customer" }),
    Service.countDocuments({ status: "active" }),
    Appointment.countDocuments(),
    Appointment.countDocuments({ status: "pending" }),
    Appointment.countDocuments({ status: "confirmed" }),
    Transaction.countDocuments({ status: "paid" }),
    Appointment.aggregate([
      { $match: { appointmentDate: { $regex: `^${year}-` } } },
      { $group: { _id: { $substr: ["$appointmentDate", 5, 2] }, count: { $sum: 1 } } },
    ]),
  ]);
  const byMonth = Array.from({ length: 12 }, (_, i) => monthly.find((m) => m._id === String(i + 1).padStart(2, "0"))?.count || 0);
  res.json({
    success: true,
    data: { customers, activeServices, appointments: total, pending, confirmed, successfulPayments: paidCount, byMonth },
  });
});

export const customerStats = asyncHandler(async (req, res) => {
  const rows = await Appointment.aggregate([
    { $match: { customerId: req.user.id } },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);
  const get = (s) => rows.find((r) => r._id === s)?.count || 0;
  res.json({
    success: true,
    data: { total: rows.reduce((n, r) => n + r.count, 0), pending: get("pending"), confirmed: get("confirmed"), cancelled: get("cancelled") },
  });
});
