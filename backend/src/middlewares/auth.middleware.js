import jwt from "jsonwebtoken";
import config from "../config/config.js";

// Verifies the short-lived access token sent as `Authorization: Bearer <token>`.
// This is what populates req.user, which every controller (getMe,
// getUserSessions, logout, createStore, etc.) relies on.
export function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Access token is missing" });
  }

  const accessToken = authHeader.split(" ")[1];

  try {
    // Explicit algorithm whitelist — without this, jwt.verify() will accept
    // any algorithm header the token itself claims, including 'none' or a
    // mismatched asymmetric alg, opening the door to algorithm-confusion
    // attacks. Pinning to HS256 (the only algorithm this app ever signs
    // with) closes that off entirely.
    const decoded = jwt.verify(accessToken, config.JWT_SECRET, { algorithms: ["HS256"] });
    req.user = {
      userId: decoded.userId,
      role: decoded.role,
      sessionId: decoded.sessionId,
    };
    next();
  } catch (error) {
    // Expired or invalid access token — the frontend's Axios interceptor is
    // responsible for catching this 401, silently calling /auth/refresh,
    // and retrying the original request once. This middleware's only job
    // is to say "this specific token didn't work," not to handle refresh.
    return res.status(401).json({ message: "Invalid or expired access token" });
  }
}

// Route-level authorization guard — this is the actual security boundary
// (not the frontend's nav-hiding or Next.js middleware, which are UX only).
// Usage: router.use(authenticate, checkRole(["admin"]))
export function checkRole(allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: "You do not have permission to perform this action" });
    }
    next();
  };
}