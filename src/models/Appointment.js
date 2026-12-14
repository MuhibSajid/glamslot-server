import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema(
  {
    serviceId: { type: mongoose.Schema.Types.ObjectId, ref: "Service", required: true },
    customerId: { type: String, required: true, index: true }, // Better Auth user id
    appointmentDate: { type: String, required: true, match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"] },
    timeSlot: { type: String, required: true, trim: true },
    message: { type: String, trim: true, maxlength: 500, default: "" },
    servicePrice: { type: Number, required: true, min: 0 },
    paymentStatus: { type: String, enum: ["unpaid", "paid"], default: "unpaid" },
    status: { type: String, enum: ["pending", "confirmed", "cancelled"], default: "pending" },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Only one ACTIVE (pending/confirmed) appointment per service + date + slot.
appointmentSchema.index(
  { serviceId: 1, appointmentDate: 1, timeSlot: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ["pending", "confirmed"] } } }
);

export const Appointment = mongoose.model("Appointment", appointmentSchema, "appointments");
