import express from 'express';
const router = express.Router();

import { authenticate, checkRole } from '../middlewares/auth.middleware.js';
import { attachStoreScope } from '../middlewares/attachStoreScope.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';

import {
  createSaleSchema,
  updateSaleNotesSchema,
  saleIdParamSchema,
  getSalesQuerySchema,
} from '../validations/sale.validation.js';

import {
  createSale,
  getSales,
  getSaleById,
  updateSaleNotes,
  cancelSale,
  updateSalePayment,
} from '../controllers/sale.controller.js';

// Every sale route: verify the token, confirm the role, then resolve store scope.
router.use(authenticate, checkRole(['admin', 'store_owner']), attachStoreScope);

router.post('/', validate(createSaleSchema), createSale);
router.get('/', validate(getSalesQuerySchema, 'query'), getSales);
router.get('/:id', validate(saleIdParamSchema, 'params'), getSaleById);
router.patch(
  '/:id/notes',
  validate(saleIdParamSchema, 'params'),
  validate(updateSaleNotesSchema),
  updateSaleNotes
);
router.patch('/:id/cancel', validate(saleIdParamSchema, 'params'), cancelSale);
router.patch('/:id/payment', validate(saleIdParamSchema, 'params'), updateSalePayment);
export default router;