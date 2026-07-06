import express from "express";
import {
  createStore,
  getStores,
  getStoreById,
  updateStoreStatus,
  resendStoreInvite,
  resendInvite
} from "../controllers/store.controller.js";
import { authenticate, checkRole } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  createStoreSchema,
  updateStoreStatusSchema,
  storeIdParamSchema,
  resendInviteSchema,
} from "../validations/store.validation.js";

import { setPasswordRateLimiter } from '../middlewares/rateLimiter.middleware.js'
const router = express.Router();

router.use(authenticate, checkRole(["admin"]));

router.post("/", validate(createStoreSchema), createStore);
router.get("/", getStores);
router.get("/:id", validate(storeIdParamSchema, "params"), getStoreById);
router.patch(
  "/:id/status",
  validate(storeIdParamSchema, "params"),
  validate(updateStoreStatusSchema),
  updateStoreStatus,
);
router.post(
  "/:id/resend-invite",
  validate(storeIdParamSchema, "params"),
  resendStoreInvite,
);
router.post("/resend-invite", setPasswordRateLimiter, validate(resendInviteSchema), resendInvite);

export default router;