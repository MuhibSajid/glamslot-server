import { createLocalJWKSet, jwtVerify } from "jose";
import { getAuth } from "../auth/auth.js";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { AppError, asyncHandler } from "../utils/AppError.js";

let jwks;
let jwksLoadedAt = 0;
const JWKS_TTL = 5 * 60 * 1000;

async function getJwks(force = false) {
  if (!jwks || force || Date.now() - jwksLoadedAt > JWKS_TTL) {
    const keys = await getAuth().api.getJwks();
    jwks = createLocalJWKSet(keys);
    jwksLoadedAt = Date.now();
  }
  return jwks;
}

async function verifyToken(token) {
  const opts = { issuer: env.authUrl, audience: env.authUrl };
  try {
    return await jwtVerify(token, await getJwks(), opts);
  } catch (err) {
    // key may have rotated: refresh once and retry
    if (err.code === "ERR_JWKS_NO_MATCHING_KEY") return jwtVerify(token, await getJwks(true), opts);
    throw err;
  }
}

/**
 * Verifies the Bearer JWT, then loads the user from the DB so that
 * role and isBlocked are always current (never trusted from the token).
 */
export const verifyJWT = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) throw new AppError("Authentication required", 401);

  let payload;
  try {
    ({ payload } = await verifyToken(header.slice(7)));
  } catch {
    throw new AppError("Invalid or expired token", 401);
  }

  const user = await User.findById(payload.id).lean();
  if (!user) throw new AppError("User not found", 401);
  if (user.isBlocked) throw new AppError("Your account has been blocked", 403, "BLOCKED");

  req.user = { id: String(user._id), name: user.name, email: user.email, image: user.image, role: user.role || "customer" };
  next();
});

export const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) return next(new AppError("Authentication required", 401));
    if (!roles.includes(req.user.role)) return next(new AppError("You do not have permission to do this", 403));
    next();
  };
