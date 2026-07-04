import express from "express";
import {
  loginUser,
  refreshAccessToken,
  logout,
  getMe,
  getUserSessions,
  setPassword,
} from "../controllers/auth.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  loginRateLimiter,
  setPasswordRateLimiter,
  refreshRateLimiter,
} from "../middlewares/rateLimiter.middleware.js";
import { loginSchema, setPasswordSchema } from "../validations/auth.validation.js";

const router = express.Router();

// Public — no token required yet
router.post("/login", loginRateLimiter, validate(loginSchema), loginUser);
router.post("/refresh", refreshRateLimiter, refreshAccessToken); // reads the httpOnly cookie itself, not the access token
router.post("/set-password", setPasswordRateLimiter, validate(setPasswordSchema), setPassword); // consumes the emailed invite token, not an access token

// logout intentionally does NOT require `authenticate` — it only reads and
// revokes the session tied to the refreshToken cookie, so it still works
// even if the in-memory access token has already expired client-side.
router.post("/logout", logout);

// Protected — require a valid access token
router.get("/me", authenticate, getMe);
router.get("/sessions", authenticate, getUserSessions);

export default router;