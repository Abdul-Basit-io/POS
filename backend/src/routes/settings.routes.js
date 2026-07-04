import express from 'express';
import { getSettings, updateSettings, resetSettings } from '../controllers/settings.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { updateSettingsSchema } from '../validations/settings.validation.js';

const router = express.Router();

// No checkRole restriction here — both admin and store_owner are allowed,
// with per-store authorization enforced inside settings.controller.js
// (resolveStoreScope), same pattern as category/customer/product routes.
router.get('/settings', authenticate, getSettings);
router.patch('/settings', authenticate, validate(updateSettingsSchema), updateSettings);
router.post('/settings/reset', authenticate, resetSettings);

export default router;