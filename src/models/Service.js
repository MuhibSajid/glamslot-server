import mongoose from "mongoose";

const serviceSchema = new mongoose.Schema(
  {
    serviceName: { type: String, required: [true, "Service name is required"], trim: true, maxlength: 120 },
    category: { type: String, required: [true, "Category is required"], trim: true },
    description: { type: String, required: [true, "Description is required"], trim: true },
    price: {
      type: Number,
      required: [true, "Price is required"],
      validate: { validator: (v) => Number.isFinite(v) && v > 0, message: "Price must be a positive number" },
    },
    duration: {
      type: Number,
      required: [true, "Duration is required"],
      validate: { validator: (v) => Number.isFinite(v) && v > 0, message: "Duration must be a positive number" },
    },
    image: { type: String, required: [true, "Service image is required"] },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

serviceSchema.index({ serviceName: "text" });
serviceSchema.index({ status: 1, category: 1, price: 1 });

export const Service = mongoose.model("Service", serviceSchema, "services");
