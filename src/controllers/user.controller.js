import { User } from "../models/User.js";
import { AppError, asyncHandler } from "../utils/AppError.js";

export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id, "name email image role isBlocked phone").lean();
  res.json({ success: true, data: user });
});

// Whitelist: role / isBlocked / email can never be changed from here.
export const updateMe = asyncHandler(async (req, res) => {
  const update = {};
  if (req.body.name !== undefined) {
    const name = String(req.body.name).trim();
    if (name.length < 2) throw new AppError("Name must be at least 2 characters", 400);
    update.name = name;
  }
  if (req.body.phone !== undefined) update.phone = String(req.body.phone).trim().slice(0, 30);
  if (req.body.image !== undefined) update.image = String(req.body.image);
  update.updatedAt = new Date();

  const user = await User.findByIdAndUpdate(req.user.id, { $set: update }, { new: true }).select("name email image role isBlocked phone").lean();
  res.json({ success: true, data: user });
});

// GET /api/users  (admin) -> customers only
export const listCustomers = asyncHandler(async (req, res) => {
  const users = await User.find({ role: "customer" }, "name email image isBlocked createdAt").sort({ createdAt: -1 }).lean();
  res.json({ success: true, data: users });
});

const setBlocked = (value) =>
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) throw new AppError("User not found", 404);
    if (user.role === "admin") throw new AppError("Admin accounts cannot be blocked", 400);
    user.isBlocked = value;
    await user.save();
    res.json({ success: true, data: { _id: user._id, name: user.name, email: user.email, isBlocked: user.isBlocked } });
  });

export const blockUser = setBlocked(true);
export const unblockUser = setBlocked(false);
