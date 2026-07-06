import express from 'express';
const router = express.Router();

import { attachStoreScope } from '../middlewares/attachStoreScope.middleware.js';
import { authenticate, checkRole } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { getDashboardQuerySchema } from '../validations/dashboard.validation.js';
import { getDashboard } from '../controllers/dashboard.controller.js';

// Dashboard is read-only analytics — authenticate + role check only.
// No attachStoreScope here: store scoping for admin-vs-store_owner is
// resolved inside dashboard.service.js's buildStoreMatch, since admins are
// allowed to optionally view a single store via ?store= while still
// defaulting to full SaaS-wide analytics.
router.use(authenticate, checkRole(['admin', 'store_owner']), attachStoreScope);

router.get('/', validate(getDashboardQuerySchema, 'query'), getDashboard);

export default router;