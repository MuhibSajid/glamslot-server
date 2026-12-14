import { verifyJWT } from "./auth.js";

// Attaches req.user when a valid Bearer token is present; otherwise continues anonymously.
export const optionalAuth = (req, res, next) => {
  if (!req.headers.authorization) return next();
  verifyJWT(req, res, (err) => (err ? next() : next()));
};
