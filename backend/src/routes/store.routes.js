import express from "express";
import {
  createStore,
  getStores,
  getStoreById,
  updateStoreStatus,
} from "../controllers/store.controller.js";
import { authenticate, checkRole } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  createStoreSchema,
  updateStoreStatusSchema,
  storeIdParamSchema,
} from "../validations/store.validation.js";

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

export default router;