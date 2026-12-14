import { Service } from "../models/Service.js";
import { Appointment } from "../models/Appointment.js";
import { AppError, asyncHandler } from "../utils/AppError.js";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const FIELDS = ["serviceName", "category", "description", "price", "duration", "image", "status"];
const pick = (body) => Object.fromEntries(FIELDS.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));

// GET /api/services?search=&category=&sort=price_asc|price_desc|newest&page=&limit=
// Public listing shows ACTIVE services only. Admin can pass ?all=true.
export const listServices = asyncHandler(async (req, res) => {
  const { search, category, sort = "newest", all } = req.query;
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 12, 1), 100);

  const filter = {};
  const isAdminAll = all === "true" && req.user?.role === "admin";
  if (!isAdminAll) filter.status = "active";
  if (search?.trim()) filter.serviceName = { $regex: escapeRegex(search.trim()), $options: "i" };
  if (category && category !== "all") filter.category = category;

  const sorts = { price_asc: { price: 1 }, price_desc: { price: -1 }, newest: { createdAt: -1 } };

  const [items, total] = await Promise.all([
    Service.find(filter).sort(sorts[sort] || sorts.newest).skip((page - 1) * limit).limit(limit).lean(),
    Service.countDocuments(filter),
  ]);

  res.json({ success: true, data: items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

export const listCategories = asyncHandler(async (req, res) => {
  const categories = await Service.distinct("category", { status: "active" });
  res.json({ success: true, data: categories.sort() });
});

export const getService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id).lean();
  if (!service || (service.status === "inactive" && req.user?.role !== "admin")) {
    throw new AppError("Service not found", 404);
  }
  res.json({ success: true, data: service });
});

export const createService = asyncHandler(async (req, res) => {
  const service = await Service.create(pick(req.body));
  res.status(201).json({ success: true, data: service });
});

export const updateService = asyncHandler(async (req, res) => {
  const service = await Service.findByIdAndUpdate(req.params.id, pick(req.body), {
    new: true,
    runValidators: true,
  });
  if (!service) throw new AppError("Service not found", 404);
  res.json({ success: true, data: service });
});

export const toggleServiceStatus = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) throw new AppError("Service not found", 404);
  service.status = service.status === "active" ? "inactive" : "active";
  await service.save();
  res.json({ success: true, data: service });
});

export const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) throw new AppError("Service not found", 404);
  const inUse = await Appointment.exists({ serviceId: service._id, status: { $in: ["pending", "confirmed"] } });
  if (inUse) throw new AppError("This service has active appointments. Mark it inactive instead.", 409);
  await service.deleteOne();
  res.json({ success: true, message: "Service deleted" });
});
