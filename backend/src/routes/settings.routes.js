import express from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import { attachStoreScope } from '../middlewares/attachStoreScope.middleware.js';
import { getSettings, updateSettings, resetSettings } from '../controllers/settings.controller.js';
import { validate } from '../middlewares/validate.middleware.js';
import { updateSettingsSchema } from '../validations/settings.validation.js';

const router = express.Router();

router.get('/', authenticate, attachStoreScope, getSettings);
router.patch('/', authenticate, attachStoreScope, validate(updateSettingsSchema), updateSettings);
router.post('/reset', authenticate, attachStoreScope, resetSettings);

export default router;