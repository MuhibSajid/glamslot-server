import mongoose from "mongoose";

// The "users" collection is owned by Better Auth. This model is a read/update view of it.
const userSchema = new mongoose.Schema(
  {
    name: String,
    email: String,
    image: String,
    role: { type: String, enum: ["customer", "admin"], default: "customer" },
    isBlocked: { type: Boolean, default: false },
    phone: String,
  },
  { strict: false, timestamps: false }
);

export const User = mongoose.model("User", userSchema, "users");
