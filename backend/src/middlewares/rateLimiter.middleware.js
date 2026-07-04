import rateLimit from "express-rate-limit";

// Check if we are in development mode
const isDev = "development";

// Shared JSON error shape
const rateLimitHandler = (req, res) => {
  res.status(429).json({
    message: "Too many requests. Please try again later.",
  });
};

// Login: Dev me 1000 attempts, Prod me 5 attempts per 15 mins
export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 1000 : 5, // Dev me limit barha di
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
  validate: { trustProxy: false },
});

// Set-password: Dev me 1000 attempts per hour, Prod me 3
export const setPasswordRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: isDev ? 1000 : 3, // Dev me limit barha di
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
  validate: { trustProxy: false },
});

// Refresh: Dev me 2000 attempts, Prod me 10
export const refreshRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 2000 : 10, // Dev me limit barha di
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
  validate: { trustProxy: false },
});